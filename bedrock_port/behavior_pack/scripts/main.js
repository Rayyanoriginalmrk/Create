import { world, system, Direction } from "@minecraft/server";

console.warn("Create Bedrock Edition scripts initialized.");

// Register custom components
world.beforeEvents.worldInitialize.subscribe((event) => {
    event.blockComponentRegistry.registerCustomComponent("create:shaft_placement", {
        beforeOnPlayerPlace: (arg) => {
            const face = arg.face;
            const permutationToPlace = arg.permutationToPlace;
            let axis = 0; // 0 = x, 1 = y, 2 = z

            if (face === Direction.Up || face === Direction.Down) {
                axis = 1; // y
            } else if (face === Direction.North || face === Direction.South) {
                axis = 2; // z
            } else if (face === Direction.East || face === Direction.West) {
                axis = 0; // x
            }

            arg.permutationToPlace = permutationToPlace.withState("create:axis", axis);
        },
        onTick: (arg) => {
            // Logic for ticking kinetic network can go here
            // e.g. update entity rotation speed
        }
    });
    event.componentRegistry.registerCustomComponent("create:kinetic_dummy_tick", {
        onTick: (event) => {
            const entity = event.entity;
            const block = entity.dimension.getBlock({x: Math.floor(entity.location.x), y: Math.floor(entity.location.y), z: Math.floor(entity.location.z)});
            if (!block || block.typeId !== "create:andesite_shaft") {
                entity.remove();
            }
        }
    });
});

world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const { block } = event;
    if (block.typeId === "create:andesite_shaft") {
        // Spawn dummy entity for rendering
        const entity = block.dimension.spawnEntity("create:kinetic_dummy", {
            x: block.x + 0.5,
            y: block.y,
            z: block.z + 0.5
        });

        // Match the entity rotation to the block axis
        const axis = block.permutation.getState("create:axis");
        if (axis === 0) { // x axis
            entity.setRotation({x: 0, y: 0, z: 90});
        } else if (axis === 2) { // z axis
            entity.setRotation({x: 90, y: 0, z: 0});
        }

        console.warn(`Andesite shaft placed at ${block.x}, ${block.y}, ${block.z}. Spawned dummy.`);
    }
});

// Clean up dummy entity when block is broken or missing
system.runInterval(() => {
    // A robust way would be to keep track of placed entities and verify block exists.
    // For now we will rely on player break event as primary, and we can add custom
    // tick components to entities that kill themselves if the block isn't a shaft.
}, 20);

world.beforeEvents.playerBreakBlock.subscribe((event) => {
    const { block } = event;
    if (block.typeId === "create:andesite_shaft") {
        const entities = block.dimension.getEntitiesAtBlockLocation({x: block.x, y: block.y, z: block.z});
        for (const entity of entities) {
            if (entity.typeId === "create:kinetic_dummy") {
                entity.remove();
            }
        }
    }
});