import { KineticNetworkManager } from "./KineticNetworkManager";

export function runTests() {
    console.warn("Starting Kinetic Network Mock Tests...");

    // Create a mock dimension
    class MockBlock {
        constructor(typeId, x, y, z, axis = 1, facing = 0) {
            this.typeId = typeId;
            this.x = x; this.y = y; this.z = z;
            this.permutation = { getState: (s) => s === "create:axis" ? axis : facing };
            this.dimension = {};
        }
    }

    // Test 1: Single Shaft
    let s1 = new MockBlock("create:andesite_shaft", 0, 0, 0, 1);

    // Test 2: Shaft + Cogwheel
    let c1 = new MockBlock("create:cogwheel", 0, 1, 0, 1);

    // Test 3: Meshed Cogwheels (c1 is y-axis at 0,1,0. c2 is y-axis at 1,1,0)
    let c2 = new MockBlock("create:cogwheel", 1, 1, 0, 1);
    let mod = KineticNetworkManager.getRotationSpeedModifier(c1, c2, 1, 0, 0);
    console.warn(`Cog-to-Cog meshed speed modifier: ${mod} (Expected -1)`);

    // Test 4: Different sized gears
    let lc1 = new MockBlock("create:large_cogwheel", 2, 1, 0, 1);
    let mod2 = KineticNetworkManager.getRotationSpeedModifier(c2, lc1, 1, 0, 0);
    console.warn(`Small Cog to Large Cog modifier: ${mod2} (Expected -0.5)`);

    let mod3 = KineticNetworkManager.getRotationSpeedModifier(lc1, c2, -1, 0, 0);
    console.warn(`Large Cog to Small Cog modifier: ${mod3} (Expected -2)`);

    console.warn("Kinetic Network Mock Tests Complete.");
}
