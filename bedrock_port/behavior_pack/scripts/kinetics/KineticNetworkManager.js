import { world, system, Direction } from "@minecraft/server";

export class KineticNetwork {
    constructor(id) {
        this.id = id;
        this.members = new Set(); // Set of block position strings "x,y,z"
        this.capacity = 0;
        this.stress = 0;
        this.overloaded = false;
    }
}

export class KineticNetworkManager {
    static networks = new Map();
    static blockToNetwork = new Map();
    static generators = new Set(); // Set of "x,y,z" strings tracking known generators
    static nextNetworkId = 1;

    static getPosString(x, y, z) {
        return `${x},${y},${z}`;
    }

    static getAxisFromState(block) {
        try {
            return block.permutation.getState("create:axis");
        } catch(e) {
            try {
                // Blocks like Hand Crank or Fan use facing, not axis.
                // 0=D, 1=U -> Y(1); 2=N, 3=S -> Z(2); 4=W, 5=E -> X(0)
                const facing = block.permutation.getState("create:facing");
                if (facing === 0 || facing === 1) return 1;
                if (facing === 2 || facing === 3) return 2;
                if (facing === 4 || facing === 5) return 0;
                return -1;
            } catch (err) {
                return -1;
            }
        }
    }

    // Returns a speed modifier multiplier between two blocks.
    // 0 = not connected, 1 = connected same direction, -1 = meshed gear (reversed)
    static getRotationSpeedModifier(fromBlock, toBlock, dx, dy, dz) {
        if (!fromBlock.typeId.startsWith("create:") || !toBlock.typeId.startsWith("create:")) return 0;

        const fromAxis = this.getAxisFromState(fromBlock);
        const toAxis = this.getAxisFromState(toBlock);

        // --- Shaft Connections ---
        // Shaft, Encased Chain Drive, Speedometer, Stressometer, Cogwheels, Fan (shaft side)
        const isFromShaftLike = ["create:andesite_shaft", "create:cogwheel", "create:large_cogwheel", "create:encased_chain_drive", "create:speedometer", "create:stressometer", "create:encased_fan"].includes(fromBlock.typeId);
        const isToShaftLike = ["create:andesite_shaft", "create:cogwheel", "create:large_cogwheel", "create:encased_chain_drive", "create:speedometer", "create:stressometer", "create:encased_fan"].includes(toBlock.typeId);

        if (isFromShaftLike && isToShaftLike && fromAxis === toAxis && fromAxis !== -1) {
            // Must be adjacent along the axis
            if ((fromAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                (fromAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                (fromAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                return 1;
            }
        }

        // --- Encased Chain Drive Special Connections ---
        if (fromBlock.typeId === "create:encased_chain_drive" && toBlock.typeId === "create:encased_chain_drive") {
            if (fromAxis === toAxis) {
                // Connect if adjacent perpendicular to the axis
                if ((fromAxis === 0 && dx === 0 && (Math.abs(dy) === 1 || Math.abs(dz) === 1)) ||
                    (fromAxis === 1 && dy === 0 && (Math.abs(dx) === 1 || Math.abs(dz) === 1)) ||
                    (fromAxis === 2 && dz === 0 && (Math.abs(dx) === 1 || Math.abs(dy) === 1))) {
                    return 1;
                }
            }
        }

        // --- Gear Meshing ---
        const isFromCog = fromBlock.typeId === "create:cogwheel" || fromBlock.typeId === "create:large_cogwheel";
        const isToCog = toBlock.typeId === "create:cogwheel" || toBlock.typeId === "create:large_cogwheel";

        if (isFromCog && isToCog) {
            if (fromAxis === toAxis) {
                // To mesh, they must be orthogonal to the axis
                if ((fromAxis === 0 && dx === 0 && (Math.abs(dy) === 1 || Math.abs(dz) === 1)) ||
                    (fromAxis === 1 && dy === 0 && (Math.abs(dx) === 1 || Math.abs(dz) === 1)) ||
                    (fromAxis === 2 && dz === 0 && (Math.abs(dx) === 1 || Math.abs(dy) === 1))) {
                    if (fromBlock.typeId === "create:large_cogwheel" && toBlock.typeId === "create:cogwheel") return -2;
                    if (fromBlock.typeId === "create:cogwheel" && toBlock.typeId === "create:large_cogwheel") return -0.5;
                    return -1;
                }
            }
        }

        // --- Large Cogwheel 90-degree meshing ---
        if (fromBlock.typeId === "create:large_cogwheel" && toBlock.typeId === "create:large_cogwheel") {
            if (fromAxis !== toAxis) {
                // In Create Java, large cogs mesh at 90 degrees if they touch on a corner
                if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) === 2) {
                    // Check if axes align with the translation (e.g. from x to y, diff must have dx and dy)
                    let validAxisDiff = true;
                    if (fromAxis === 0 && dx === 0) validAxisDiff = false;
                    if (fromAxis === 1 && dy === 0) validAxisDiff = false;
                    if (fromAxis === 2 && dz === 0) validAxisDiff = false;

                    if (toAxis === 0 && dx === 0) validAxisDiff = false;
                    if (toAxis === 1 && dy === 0) validAxisDiff = false;
                    if (toAxis === 2 && dz === 0) validAxisDiff = false;

                    if (validAxisDiff) return -1;
                }
            }
        }

        // --- Generators ---
        if (fromBlock.typeId === "create:hand_crank") {
            const facing = fromBlock.permutation.getState("create:facing");
            let crankAxis = -1;
            if (facing === 0 || facing === 1) crankAxis = 1;
            if (facing === 2 || facing === 3) crankAxis = 2;
            if (facing === 4 || facing === 5) crankAxis = 0;

            if (crankAxis === toAxis) {
                if ((crankAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (crankAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (crankAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return 1;
                }
            }
        }

        if (fromBlock.typeId === "create:water_wheel") {
            if (fromAxis === toAxis) {
                if ((fromAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (fromAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (fromAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return 1;
                }
            }
        }

        // --- Gearbox Logic ---
        const isFromGB = fromBlock.typeId === "create:gearbox";
        const isToGB = toBlock.typeId === "create:gearbox";

        if (isFromGB && isToShaftLike) {
            if (toAxis !== fromAxis) {
                // Gearbox connects to orthogonal shafts and reverses them relative to input
                if ((toAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (toAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (toAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return -1;
                }
            } else if (toAxis === fromAxis) {
                // Gearbox passes through same axis with 1.0 modifier
                if ((toAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (toAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (toAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return 1;
                }
            }
        }

        if (isToGB && isFromShaftLike) {
            if (fromAxis !== toAxis) {
                if ((fromAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (fromAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (fromAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return -1;
                }
            } else if (fromAxis === toAxis) {
                if ((fromAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (fromAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (fromAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return 1;
                }
            }
        }

        // --- Clutch & Gearshift ---
        if (fromBlock.typeId === "create:clutch" || toBlock.typeId === "create:clutch") {
            const clutchBlock = fromBlock.typeId === "create:clutch" ? fromBlock : toBlock;
            if (clutchBlock.permutation.getState("create:powered") === true) return 0; // Clutch severs connection

            if (fromAxis === toAxis && fromAxis !== -1) {
                if ((fromAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (fromAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (fromAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return 1;
                }
            }
        }

        if (fromBlock.typeId === "create:gearshift" || toBlock.typeId === "create:gearshift") {
            const shiftBlock = fromBlock.typeId === "create:gearshift" ? fromBlock : toBlock;
            const mult = shiftBlock.permutation.getState("create:powered") === true ? -1 : 1;

            if (fromAxis === toAxis && fromAxis !== -1) {
                if ((fromAxis === 0 && Math.abs(dx) === 1 && dy === 0 && dz === 0) ||
                    (fromAxis === 1 && dx === 0 && Math.abs(dy) === 1 && dz === 0) ||
                    (fromAxis === 2 && dx === 0 && dy === 0 && Math.abs(dz) === 1)) {
                    return mult;
                }
            }
        }

        return 0;
    }

    static rebuildNetworks(dimension) {
        // Clear all existing networks to prepare for rebuilding from generators
        this.networks.clear();
        this.blockToNetwork.clear();

        // Find all active generators in our tracked list and rebuild
        // Dead/broken generators will be skipped because getBlock will return air
        for (const genPosStr of this.generators) {
            const [gx, gy, gz] = genPosStr.split(',').map(Number);
            const genBlock = dimension.getBlock({x: gx, y: gy, z: gz});
            if (genBlock && genBlock.typeId.startsWith("create:")) {
                if (genBlock.typeId === "create:hand_crank") {
                    this.propagateFromGenerator(dimension, gx, gy, gz, 32, 128);
                } else if (genBlock.typeId === "create:water_wheel") {
                    this.propagateFromGenerator(dimension, gx, gy, gz, 16, 256);
                }
            } else {
                // It was broken, remove it from known generators
                this.generators.delete(genPosStr);
            }
        }

        // Note: any block that is NOT reached by a generator during rebuild
        // needs to have its speed set to 0.
        // Since we don't have a list of *all* blocks, we rely on the breaking event
        // zeroing out adjacent speeds, or we could track all kinetic blocks.
        // In a true final implementation, we would keep a global `allKineticBlocks` set.
    }

    // Breadth-First Search to propagate network
    static propagateFromGenerator(dimension, genX, genY, genZ, baseSpeed, baseCapacity) {
        const netId = this.nextNetworkId++;
        const net = new KineticNetwork(netId);
        this.networks.set(netId, net);

        let queue = [{x: genX, y: genY, z: genZ, speed: baseSpeed}];
        let visited = new Set();

        let totalCapacity = baseCapacity * Math.abs(baseSpeed);
        let totalStress = 0;

        const blockSpeeds = new Map(); // "x,y,z" -> speed

        while(queue.length > 0) {
            const curr = queue.shift();
            const currPosStr = this.getPosString(curr.x, curr.y, curr.z);

            if (visited.has(currPosStr)) continue;
            visited.add(currPosStr);

            net.addMember(currPosStr);
            this.blockToNetwork.set(currPosStr, netId);
            blockSpeeds.set(currPosStr, curr.speed);

            const currBlock = dimension.getBlock({x: curr.x, y: curr.y, z: curr.z});
            if (!currBlock) continue;

            // Real Create java stress values mapped to Bedrock
            // Shafts/Cogs usually have 0 base stress impact, machines have real impact
            let blockBaseStress = 0;
            const type = currBlock.typeId;
            if (type === "create:andesite_shaft") blockBaseStress = 0;
            else if (type === "create:cogwheel") blockBaseStress = 0;
            else if (type === "create:large_cogwheel") blockBaseStress = 0;
            else if (type === "create:gearbox") blockBaseStress = 0;
            else if (type === "create:clutch") blockBaseStress = 0;
            else if (type === "create:gearshift") blockBaseStress = 0;
            else if (type === "create:encased_chain_drive") blockBaseStress = 0;
            // Diagnostic blocks do have a tiny stress impact in Java (usually 0 or very small)
            else if (type === "create:speedometer") blockBaseStress = 0;
            else if (type === "create:stressometer") blockBaseStress = 0;
            else if (type === "create:encased_fan") blockBaseStress = 2; // Fans have stress impact

            totalStress += blockBaseStress * Math.abs(curr.speed);

            // Find neighbors
            const adjacents = [
                { dx: 1, dy: 0, dz: 0 }, { dx: -1, dy: 0, dz: 0 },
                { dx: 0, dy: 1, dz: 0 }, { dx: 0, dy: -1, dz: 0 },
                { dx: 0, dy: 0, dz: 1 }, { dx: 0, dy: 0, dz: -1 }
            ];

            for (const adj of adjacents) {
                const nx = curr.x + adj.dx;
                const ny = curr.y + adj.dy;
                const nz = curr.z + adj.dz;
                const nPosStr = this.getPosString(nx, ny, nz);

                if (visited.has(nPosStr)) continue;

                const nBlock = dimension.getBlock({x: nx, y: ny, z: nz});
                if (nBlock) {
                    const modifier = this.getRotationSpeedModifier(currBlock, nBlock, adj.dx, adj.dy, adj.dz);
                    if (modifier !== 0) {
                        const newSpeed = curr.speed * modifier;
                        queue.push({x: nx, y: ny, z: nz, speed: newSpeed});
                    }
                }
            }
        }

        net.capacity = totalCapacity;
        net.stress = totalStress;
        net.overloaded = totalStress > totalCapacity;

        // Broadcast speeds to entities
        for (const [posStr, speed] of blockSpeeds.entries()) {
            const [x, y, z] = posStr.split(',').map(Number);
            const entities = dimension.getEntitiesAtBlockLocation({x, y, z});
            for (const entity of entities) {
                if (entity.typeId.includes("dummy")) {
                    entity.setProperty("create:speed", net.overloaded ? 0 : speed);
                }
            }
        }
    }
}
