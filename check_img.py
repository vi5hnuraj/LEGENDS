import re

with open('index.html', 'r') as f:
    html = f.read()

# Find all img tags
img_tags = re.findall(r'<img[^>]*>', html)

for i, img in enumerate(img_tags):
    if 'data-src=' not in img:
        print(f"No data-src in img tag {i}: {img}")
