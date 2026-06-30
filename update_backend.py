import re

with open("backend.py", "r") as f:
    content = f.read()

# Remove HTML requests from prompts
content = re.sub(
    r'Provide a highly readable, structured HTML response using <h4>, <ul>, and <p> \(do not use markdown\)\. ',
    r'Provide a highly readable response using Markdown formatting. ',
    content
)
content = re.sub(
    r'IMPORTANT: Format your entire response as clean, raw HTML \(do not use markdown\)\. [^\n]*\n[^\n]*\n',
    r'IMPORTANT: Use Markdown formatting for structure and readability. ',
    content
)

# Replace all return blocks in the endpoints to standardize schema
# Wait, this is tricky with regex. I will write a simple python script to do the replacement safely.

with open("backend.py", "w") as f:
    f.write(content)

