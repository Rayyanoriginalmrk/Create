/**
 * Derived Kinetic Rules from Java Create Source
 *
 * --- Rotation Propagation & Gear Ratios (`RotationPropagator.java`) ---
 * 1. Default (Linear/Shaft) connection: Ratio is 1.
 * 2. Large Gear to Large Gear (meshed): Ratio is -1 (inverts direction).
 * 3. Large Gear to Small Cog (meshed): Ratio is -2 or -0.5 depending on the direction of traversal (Speed scales x2 when small cog is driven by large cog).
 * 4. Small Cog to Small Cog (meshed): Ratio is -1.
 * 5. Gearboxes reverse rotation for the orthogonal axes (ratio = -1 for shaft_z vs shaft_x relative to input).
 *
 * --- Network Formulation & Splitting (`KineticNetwork.java` & `TorquePropagator.java`) ---
 * 1. A network is a graph of connected kinetic blocks.
 * 2. When a block is broken, the network splits. The proper way to evaluate this is to wipe the old network and do a Breadth-First Search (BFS) or Depth-First Search (DFS) from the remaining generator(s) to rebuild the network(s).
 * 3. Generators have an "added stress capacity" (base capacity). Consumers have a "stress applied" (base stress impact).
 *
 * --- Stress & Capacity Math (`KineticNetwork.java`) ---
 * 1. Actual Capacity (generated) = base_capacity * (abs(generated_speed) / 256) -> Create uses `getStressMultiplierForSpeed` which is typically `abs(speed) / 256`. Actually, Create normalizes stress/capacity to rotation speed. Wait, `getStressMultiplierForSpeed` actually just multiplies by `abs(speed)`.
 *    - In Create Java: `getActualCapacityOf(be) = sources.get(be) * abs(be.getGeneratedSpeed())` (where speed is RPM).
 *    - In Create Java: `getActualStressOf(be) = members.get(be) * abs(be.getTheoreticalSpeed())`.
 * 2. Total Network Capacity = Sum of (Base Capacity * abs(Speed)) for all generators.
 * 3. Total Network Stress = Sum of (Base Stress * abs(Speed)) for all consumers.
 * 4. Overload condition: If Total Stress > Total Capacity, the network is overloaded.
 *    - When overloaded, the `speed` property on ALL blocks in the network becomes 0 (they stop rotating).
 *
 * --- Directional & Block State Rules ---
 * 1. The `axis` state (0=x, 1=y, 2=z) determines if gears mesh or shafts connect in-line.
 * 2. Two shafts connect if their axes align and they are adjacent along that axis.
 * 3. Cogwheels mesh if their axes are parallel and they are adjacent along an orthogonal axis.
 */