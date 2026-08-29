import { world, system, Direction } from "@minecraft/server";
import { KineticNetworkManager } from "./kinetics/KineticNetworkManager";
import { runTests } from "./kinetics/NetworkTests";

console.warn("Create Bedrock Edition scripts initialized.");

runTests();

// Register custom components
world.beforeEvents.worldInitialize.subscribe((event) => {
    event.blockComponentRegistry.registerCustomComponent("create:kinetic_placement", {
        beforeOnPlayerPlace: (arg) => {
            const face = arg.face;
            const permutationToPlace = arg.permutationToPlace;
            let axis = 1; // 0 = x, 1 = y, 2 = z

            if (face === Direction.Up || face === Direction.Down) {
                axis = 1; // y
            } else if (face === Direction.North || face === Direction.South) {
                axis = 2; // z
            } else if (face === Direction.East || face === Direction.West) {
                axis = 0; // x
            }

            // Allow clicking on sides to change axis
            arg.permutationToPlace = permutationToPlace.withState("create:axis", axis);
        }
    });
    event.blockComponentRegistry.registerCustomComponent("create:directional_placement", {
        beforeOnPlayerPlace: (arg) => {
            const face = arg.face;
            const permutationToPlace = arg.permutationToPlace;
            let facing = 0;

            if (face === Direction.Down) facing = 0;
            else if (face === Direction.Up) facing = 1;
            else if (face === Direction.North) facing = 2;
            else if (face === Direction.South) facing = 3;
            else if (face === Direction.West) facing = 4;
            else if (face === Direction.East) facing = 5;

            arg.permutationToPlace = permutationToPlace.withState("create:facing", facing);
        }
    });
    event.blockComponentRegistry.registerCustomComponent("create:redstone_toggle", {
        onPlayerInteract: (arg) => {
            // Placeholder: Toggle redstone state manually for testing
            const block = arg.block;
            const isPowered = block.permutation.getState("create:powered");
            block.setPermutation(block.permutation.withState("create:powered", !isPowered));
        }
    });
    event.blockComponentRegistry.registerCustomComponent("create:hand_crank_interact", {
        onPlayerInteract: (arg) => {
            // Placeholder: Hand Crank injects kinetic speed into the network
            const block = arg.block;
            console.warn(`Hand Crank turned at ${block.x}, ${block.y}, ${block.z}`);
            // Logic to temporarily increase generator speed in KineticNetworkManager
        }
    });
    event.blockComponentRegistry.registerCustomComponent("create:encased_fan_tick", {
        onTick: (arg) => {
            const block = arg.block;
            const entities = block.dimension.getEntitiesAtBlockLocation({x: block.x, y: block.y, z: block.z});
            let speed = 0;
            for (const entity of entities) {
                if (entity.typeId === "create:encased_fan_dummy") {
                    try {
                        speed = entity.getProperty("create:speed");
                    } catch(e) {}
                }
            }
            if (speed !== 0) {
                // Determine direction based on facing and speed sign
                const facing = block.permutation.getState("create:facing");
                // 0=D, 1=U, 2=N, 3=S, 4=W, 5=E
                const isPushing = speed > 0; // Simplified

                let dx = 0, dy = 0, dz = 0;
                if (facing === 0) dy = -1;
                else if (facing === 1) dy = 1;
                else if (facing === 2) dz = -1;
                else if (facing === 3) dz = 1;
                else if (facing === 4) dx = -1;
                else if (facing === 5) dx = 1;

                if (!isPushing) {
                    dx *= -1; dy *= -1; dz *= -1;
                }

                const force = Math.min(Math.abs(speed) / 64, 2.0); // Simple scaling

                // Find entities in front of the fan
                const targetLocation = {
                    x: block.x + 0.5 + (dx * 2),
                    y: block.y + 0.5 + (dy * 2),
                    z: block.z + 0.5 + (dz * 2)
                };

                const affectedEntities = block.dimension.getEntities({
                    location: targetLocation,
                    maxDistance: 3
                });

                for (const ae of affectedEntities) {
                    if (!ae.typeId.includes("dummy")) {
                        try {
                            const currentVel = ae.getVelocity();
                            ae.applyImpulse({
                                x: currentVel.x + (dx * force * 0.1),
                                y: currentVel.y + (dy * force * 0.1),
                                z: currentVel.z + (dz * force * 0.1)
                            });
                        } catch(e) {} // ignore static entities
                    }
                }
            }
        }
    });
    event.componentRegistry.registerCustomComponent("create:kinetic_dummy_tick", {
        onTick: (event) => {
            const entity = event.entity;
            const block = entity.dimension.getBlock({x: Math.floor(entity.location.x), y: Math.floor(entity.location.y), z: Math.floor(entity.location.z)});
            if (!block || !block.typeId.startsWith("create:")) {
                entity.remove();
            }
        }
    });
});

world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const { block } = event;
    let dummyType = "";

    if (block.typeId === "create:andesite_shaft") {
        dummyType = "create:kinetic_dummy";
    } else if (block.typeId === "create:cogwheel") {
        dummyType = "create:cogwheel_dummy";
    } else if (block.typeId === "create:large_cogwheel") {
        dummyType = "create:large_cogwheel_dummy";
    } else if (block.typeId === "create:hand_crank") {
        dummyType = "create:hand_crank_dummy";
    } else if (block.typeId === "create:gearbox") {
        dummyType = "create:gearbox_dummy";
    } else if (block.typeId === "create:water_wheel") {
        dummyType = "create:water_wheel_dummy";
    } else if (block.typeId === "create:encased_fan") {
        dummyType = "create:encased_fan_dummy";
    } else if (block.typeId === "create:clutch" || block.typeId === "create:gearshift" || block.typeId === "create:encased_chain_drive" || block.typeId === "create:speedometer" || block.typeId === "create:stressometer") {
        // these could theoretically use custom dummies or just fallback to generic/invisible if purely rendering via block models
        // for now, we'll spawn a generic one just to hold the speed property
        dummyType = "create:kinetic_dummy";
    }

    if (dummyType !== "") {
        const entity = block.dimension.spawnEntity(dummyType, {
            x: block.x + 0.5,
            y: block.y,
            z: block.z + 0.5
        });

        if (block.typeId === "create:hand_crank" || block.typeId === "create:encased_fan") {
            const facing = block.permutation.getState("create:facing");
            if (facing === 0) entity.setRotation({x: 180, y: 0, z: 0});
            else if (facing === 1) entity.setRotation({x: 0, y: 0, z: 0});
            else if (facing === 2) entity.setRotation({x: 90, y: 0, z: 0});
            else if (facing === 3) entity.setRotation({x: -90, y: 0, z: 0});
            else if (facing === 4) entity.setRotation({x: 0, y: 0, z: -90});
            else if (facing === 5) entity.setRotation({x: 0, y: 0, z: 90});
        } else {
            const axis = block.permutation.getState("create:axis");
            if (axis === 0) { // x axis
                entity.setRotation({x: 0, y: 0, z: 90});
            } else if (axis === 2) { // z axis
                entity.setRotation({x: 90, y: 0, z: 0});
            }
        }

        if (block.typeId === "create:hand_crank" || block.typeId === "create:water_wheel") {
            KineticNetworkManager.generators.add(KineticNetworkManager.getPosString(block.x, block.y, block.z));
        }

        // Always trigger a network rebuild when a kinetic block is placed to reconnect broken graphs
        KineticNetworkManager.rebuildNetworks(block.dimension);
    }
});

world.beforeEvents.playerBreakBlock.subscribe((event) => {
    const { block } = event;
    if (block.typeId.startsWith("create:")) {
        const entities = block.dimension.getEntitiesAtBlockLocation({x: block.x, y: block.y, z: block.z});
        for (const entity of entities) {
            if (entity.typeId.includes("dummy")) {
                entity.remove();
            }
        }

        const posStr = KineticNetworkManager.getPosString(block.x, block.y, block.z);
        KineticNetworkManager.generators.delete(posStr);

        // Save dimension reference before the block native object becomes invalid on the next tick
        const dim = block.dimension;
        // Use system.run to wait until block is physically gone before rebuilding
        system.run(() => {
            KineticNetworkManager.rebuildNetworks(dim);
        });
    }
});