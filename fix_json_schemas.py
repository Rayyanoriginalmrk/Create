import json

# Fix BP Andesite Alloy
with open('bedrock_port/behavior_pack/items/andesite_alloy.json', 'r') as f:
    bp_item = json.load(f)

components = bp_item['minecraft:item']['components']
if 'minecraft:icon' in components:
    del components['minecraft:icon']
if 'minecraft:display_name' in components:
    del components['minecraft:display_name']

with open('bedrock_port/behavior_pack/items/andesite_alloy.json', 'w') as f:
    json.dump(bp_item, f, indent=2)

# Fix BP Shaft
with open('bedrock_port/behavior_pack/blocks/shaft.json', 'r') as f:
    bp_block = json.load(f)

components = bp_block['minecraft:block']['components']
if 'minecraft:display_name' in components:
    del components['minecraft:display_name']
if 'minecraft:geometry' in components:
    del components['minecraft:geometry']
if 'minecraft:material_instances' in components:
    del components['minecraft:material_instances']

with open('bedrock_port/behavior_pack/blocks/shaft.json', 'w') as f:
    json.dump(bp_block, f, indent=2)

print("Fixed BP item and block JSONs.")
