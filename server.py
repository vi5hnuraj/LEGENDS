import http.server
import urllib.request
import os
import re

PORT = 8081
DIRECTORY = os.path.dirname(os.path.abspath(__file__))
TARGET_HOST = "https://legends-six.vercel.app"

class ProxyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_GET(self):
        # Map root to index.html
        path_lower = self.path.rstrip("/")
        if self.path == "/" or path_lower == "/legends":
            self.path = "/index.html"
            return super().do_GET()
        
        # Check if local file exists
        local_path = self.translate_path(self.path)
        # Handle query strings by removing them for local file check
        if "?" in local_path:
            local_path = local_path.split("?")[0]
            
        if os.path.exists(local_path) and not os.path.isdir(local_path):
            if "?" in self.path:
                self.path = self.path.split("?")[0]
            return super().do_GET()
            
        # If it's a directory check for index.html
        if os.path.isdir(local_path):
            index_path = os.path.join(local_path, "index.html")
            if os.path.exists(index_path):
                if "?" in self.path:
                    self.path = self.path.split("?")[0]
                return super().do_GET()

        # Proxy to live website
        if self.path.startswith("/images/"):
            url = "https://images.prismic.io/legends-site/" + self.path[len("/images/"):]
        else:
            url = TARGET_HOST + self.path
        
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "Mozilla/5.0"}
            )
            with urllib.request.urlopen(req) as response:
                content = response.read()
                
                # If we proxied an HTML file or a route that returns HTML, we must rewrite paths
                content_type = response.headers.get('Content-Type', '')
                if 'text/html' in content_type:
                    # Decode, replace, encode
                    html = content.decode('utf-8')
                    html = html.replace('https://images.prismic.io/legends-site/', '/images/')
                    html = html.replace('http://images.prismic.io/legends-site/', '/images/')
                    html = html.replace('//images.prismic.io/legends-site/', '/images/')
                    html = html.replace('/images.prismic.io/legends-site/', '/images/')
                    html = html.replace('https://legends-six.vercel.app/_astro/', '/assets/')
                    html = html.replace('//legends-six.vercel.app/_astro/', '/assets/')
                    html = html.replace('/_astro/', '/assets/')
                    html = re.sub(r'\.jpg', '.webp', html)
                    html = re.sub(r'\.jpeg', '.webp', html)
                    html = re.sub(r'\.png', '.webp', html)
                    html = re.sub(r'\.webp\.webp', '.webp', html)
                    content = html.encode('utf-8')

                self.send_response(response.status)
                # Forward headers
                for key, val in response.headers.items():
                    if key.lower() not in ["content-length", "transfer-encoding", "content-encoding", "connection"]:
                        self.send_header(key, val)
                self.send_header("Content-Length", str(len(content)))
                self.end_headers()
                self.wfile.write(content)
        except Exception as e:
            self.send_error(404, f"File not found locally and proxy failed: {e}")

if __name__ == "__main__":
    server_address = ("", PORT)
    httpd = http.server.HTTPServer(server_address, ProxyHTTPRequestHandler)
    print(f"Proxy HTTP server running on port {PORT}, serving {DIRECTORY} and proxying to {TARGET_HOST}")
    httpd.serve_forever()
