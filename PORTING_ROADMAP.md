# Create Bedrock Port Roadmap

## Architecture Overview
The Java edition of Create relies heavily on Forge/Fabric capabilities, particularly:
- Custom Block Entities (`KineticBlockEntity`)
- Instanced Rendering for moving parts (contraptions)
- Custom tick loops and global torque propagation (`Create.TORQUE_PROPAGATOR`)

In Bedrock, we will reinvent the implementation using:
- **Block Permutations and Traits:** For static properties like axis and simple visual states.
- **GameTest/Script API:** To handle kinetic networks, stress, speed calculation, and network propagation.
- **Data-Driven Entities (for complex rendering/movement):** For dynamic blocks like spinning cogs, trains, and contraptions that require animations beyond simple block geometries.
- **Custom Render Controllers & Animations:** For attaching visual rotation and speed directly derived from the kinetic network in scripts.

## Implementation Phases

### Phase 1: Foundation (Current)
- Setup Bedrock `behavior_pack` and `resource_pack` directories and manifests.
- Port core items (e.g., Andesite Alloy).
- Port simple foundational kinetic blocks (e.g., Shaft) as standard Bedrock blocks with block traits (`create:axis`).

### Phase 2: Kinetic Core
- Implement the Script API module (`kinetics_network.js`) to track block entities and propagate speed/stress.
- Implement Cogwheels and Gearboxes.
- Add visual rotation via block animations or overlay entities.

### Phase 3: Intermediate Logistics
- Implement Mechanical Belts and Chutes.

### Phase 4: Complex Contraptions & Trains
- Use Bedrock entities to represent movable contraptions and trains.
