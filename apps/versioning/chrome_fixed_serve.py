from django.http import HttpResponse, Http404
from django.conf import settings
import os
import mimetypes


def serve_asset_chrome_fixed(request, file_path):
    """
    Chrome-specific asset serving that completely bypasses X-Frame-Options
    """
    try:
        # Security check
        if '..' in file_path or file_path.startswith('/'):
            raise Http404("Invalid file path")
        
        full_path = os.path.join(settings.MEDIA_ROOT, file_path)
        
        if not os.path.exists(full_path):
            raise Http404("File not found")
        
        # Get MIME type
        mime_type, _ = mimetypes.guess_type(full_path)
        if not mime_type:
            mime_type = 'application/octet-stream'
        
        # Read file
        with open(full_path, 'rb') as f:
            content = f.read()
        
        # Create response with NO X-Frame-Options header
        response = HttpResponse(content, content_type=mime_type)
        
        # Essential headers only
        response['Content-Length'] = len(content)
        response['Content-Disposition'] = f'inline; filename="{os.path.basename(full_path)}"'
        
        # CORS headers
        response['Access-Control-Allow-Origin'] = '*'
        response['Access-Control-Allow-Methods'] = 'GET, OPTIONS, HEAD'
        response['Access-Control-Allow-Headers'] = '*'
        
        # Cache headers
        response['Cache-Control'] = 'public, max-age=3600'
        
        # Explicitly remove X-Frame-Options if somehow set
        if 'X-Frame-Options' in response:
            del response['X-Frame-Options']
        
        return response
        
    except Exception as e:
        raise Http404(f"Error: {str(e)}")
