import re

with open('index.html', 'r') as f:
    content = f.read()

# Replace directory names
content = content.replace('/_astro/', '/assets/')
content = content.replace('/images.prismic.io/legends-site/', '/images/')

# Replace extensions
content = re.sub(r'\.jpg', '.webp', content)
content = re.sub(r'\.jpeg', '.webp', content)
content = re.sub(r'\.png', '.webp', content)

# Strip out query parameters from images if any, 
# wait, actually the files on disk don't have query params, 
# but the HTML might have them. If they have them, it's fine, the browser will request `.webp?auto=...` which the server will just ignore and serve the file.

with open('index.html', 'w') as f:
    f.write(content)
