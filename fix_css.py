with open('assets/prismic.BBKgHjp7.css', 'r') as f:
    c = f.read()
c = c.replace('/_astro/', '/assets/')
with open('assets/prismic.BBKgHjp7.css', 'w') as f:
    f.write(c)
