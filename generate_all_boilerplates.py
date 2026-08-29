import os
import json

blocks = """
acacia_window, acacia_window_pane, adjustable_chain_gearshift, analog_lever, andesite_alloy_block, andesite_bars, andesite_belt_funnel, andesite_casing, andesite_door, andesite_encased_shaft, andesite_funnel, andesite_ladder, andesite_pillar, andesite_scaffolding, andesite_tunnel, asurine, asurine_pillar, basin, belt, birch_window, birch_window_pane, black_nixie_tube, black_sail, black_seat, black_toolbox, black_valve_handle, blaze_burner, blue_nixie_tube, blue_sail, blue_seat, blue_toolbox, blue_valve_handle, brass_belt_funnel, brass_block, brass_casing, brass_door, brass_encased_shaft, brass_funnel, brass_ladder, brass_scaffolding, brass_tunnel, brown_nixie_tube, brown_sail, brown_seat, brown_toolbox, brown_valve_handle, calcite_pillar, cart_assembler, chocolate, chute, clutch, clipboard, cogwheel, content_observer, contraption_controls, controller_rail, controls, copper_backtank, copper_bars, copper_casing, copper_door, copper_ladder, copper_scaffolding, copper_shingles, copper_tiles, copper_valve_handle, copycat_bars, copycat_base, copycat_panel, copycat_step, creative_crate, creative_fluid_tank, creative_motor, crimsite, crimsite_pillar, crimson_window, crimson_window_pane, crushing_wheel, crushing_wheel_controller, cuckoo_clock
""".strip().split(',')

items = """
andesite_alloy, attribute_filter, bar_of_chocolate, blaze_cake, brass_hand, brass_ingot, brass_nugget, brass_sheet, builders_tea, dough, chocolate_bucket, chocolate_glazed_berries, chromatic_compound, cinder_flour, copper_ingot, copper_nugget, copper_sheet, crafter_slot_cover, crafting_blueprint, creative_blaze_cake, handheld_worldshaper, crushed_copper_ore, crushed_gold_ore, crushed_iron_ore, crushed_zinc_ore, diving_boots, diving_helmet, electron_tube, empty_schematic, goggles, extendo_grip, filter, golden_sheet, honey_bucket, honeyed_apple, iron_sheet, linked_controller, belt_connector, minecart_coupling, netherite_backtank, netherite_diving_boots, netherite_diving_helmet, experience_nugget, polished_rose_quartz, potato_cannon, powdered_obsidian, precision_mechanism, propeller, raw_zinc, red_sand_paper, refined_radiance, rose_quartz, sand_paper, schedule, schematic_and_quill, sweet_roll, tree_fertilizer, wheat_flour, whisk, super_glue, wand_of_symmetry, wrench
""".strip().split(',')

os.makedirs('bedrock_port/behavior_pack/blocks', exist_ok=True)
os.makedirs('bedrock_port/resource_pack/blocks', exist_ok=True)
os.makedirs('bedrock_port/behavior_pack/items', exist_ok=True)
os.makedirs('bedrock_port/resource_pack/items', exist_ok=True)

lang_entries = []

for block in blocks:
    b = block.strip().split('[')[0] # handle tags like chute[shape=encased]
    if not b: continue

    # BP block
    bp_block = {
      "format_version": "1.20.10",
      "minecraft:block": {
        "description": {
          "identifier": f"create:{b}",
          "menu_category": {
            "category": "construction"
          }
        },
        "components": {
          "minecraft:destructible_by_mining": {
            "seconds_to_destroy": 1.0
          }
        }
      }
    }
    with open(f'bedrock_port/behavior_pack/blocks/{b}.json', 'w') as f:
        json.dump(bp_block, f, indent=2)

    # RP block
    rp_block = {
      "format_version": "1.20.10",
      "minecraft:block": {
        "description": {
          "identifier": f"create:{b}"
        },
        "components": {
          "minecraft:material_instances": {
            "*": {
              "texture": "missing_texture",
              "render_method": "alpha_test"
            }
          }
        }
      }
    }
    with open(f'bedrock_port/resource_pack/blocks/{b}.json', 'w') as f:
        json.dump(rp_block, f, indent=2)

    name = " ".join([word.capitalize() for word in b.split('_')])
    lang_entries.append(f"tile.create:{b}.name={name}")

for item in items:
    i = item.strip()
    if not i: continue

    # BP Item
    bp_item = {
      "format_version": "1.20.10",
      "minecraft:item": {
        "description": {
          "identifier": f"create:{i}",
          "menu_category": {
            "category": "items"
          }
        },
        "components": {
          "minecraft:max_stack_size": 64
        }
      }
    }
    with open(f'bedrock_port/behavior_pack/items/{i}.json', 'w') as f:
        json.dump(bp_item, f, indent=2)

    # RP Item
    rp_item = {
      "format_version": "1.20.10",
      "minecraft:item": {
        "description": {
          "identifier": f"create:{i}",
          "category": "items"
        },
        "components": {
          "minecraft:icon": i
        }
      }
    }
    with open(f'bedrock_port/resource_pack/items/{i}.json', 'w') as f:
        json.dump(rp_item, f, indent=2)

    name = " ".join([word.capitalize() for word in i.split('_')])
    lang_entries.append(f"item.create:{i}.name={name}")

os.makedirs('bedrock_port/resource_pack/texts', exist_ok=True)
with open('bedrock_port/resource_pack/texts/en_US.lang', 'w') as f:
    f.write("\n".join(lang_entries))

print("Generated boilerplate JSONs and lang file.")
