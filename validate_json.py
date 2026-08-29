import json
import glob
import sys

files = glob.glob('bedrock_port/**/*.json', recursive=True)
has_error = False

for f in files:
    try:
        with open(f, 'r') as file:
            json.load(file)
            print(f"{f}: OK")
    except Exception as e:
        print(f"{f}: ERROR - {e}")
        has_error = True

if has_error:
    sys.exit(1)
