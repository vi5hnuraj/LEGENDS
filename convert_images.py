import os
import glob
from PIL import Image
import pillow_heif

# Register HEIF/AVIF opener
pillow_heif.register_heif_opener()

images_dir = "images"
files = glob.glob(f"{images_dir}/*")

for filepath in files:
    if filepath.endswith(".webp") or os.path.isdir(filepath):
        continue
    
    try:
        img = Image.open(filepath)
        base, _ = os.path.splitext(filepath)
        new_filepath = f"{base}.webp"
        
        img.save(new_filepath, format="webp", quality=80)
        print(f"Converted {filepath} to {new_filepath}")
        
        if filepath != new_filepath:
            os.remove(filepath)
            
    except Exception as e:
        print(f"Failed to process {filepath}: {e}")
