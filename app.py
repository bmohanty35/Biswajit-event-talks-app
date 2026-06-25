import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
cache = {
    'data': None,
    'last_updated': None
}

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_html_tags(html_str):
    """Remove HTML tags, resolve common entities, and return plain text."""
    if not html_str:
        return ""
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', html_str)
    # Replace common HTML entities
    entities = {
        '&nbsp;': ' ',
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&#39;': "'",
        '&ldquo;': '"',
        '&rdquo;': '"',
        '&lsquo;': "'",
        '&rsquo;': "'",
    }
    for ent, val in entities.items():
        text = text.replace(ent, val)
    # Clean up multiple whitespaces and newlines
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_html_updates(html_content, date_str, link_href):
    """Split the entry content by <h3> headings to get individual granular updates."""
    if not html_content:
        return []
    
    # Split content by <h3>Category</h3>
    # parts will be like: [text_before, category1, content1, category2, content2, ...]
    parts = re.split(r'<h3>(.*?)</h3>', html_content)
    
    updates = []
    
    # If no <h3> was found, the whole content is one update
    if len(parts) == 1:
        content_html = html_content.strip()
        if content_html:
            updates.append({
                'date': date_str,
                'type': 'Update',
                'content_html': content_html,
                'content_text': clean_html_tags(content_html),
                'link': link_href,
                'id': f"{date_str.replace(' ', '_').replace(',', '')}-0"
            })
        return updates
    
    # If there is text before the first <h3>
    first_part = parts[0].strip()
    if first_part:
        updates.append({
            'date': date_str,
            'type': 'Update',
            'content_html': first_part,
            'content_text': clean_html_tags(first_part),
            'link': link_href,
            'id': f"{date_str.replace(' ', '_').replace(',', '')}-0"
        })
        
    # Process pairs: category, content
    index = 1
    for i in range(1, len(parts), 2):
        category = parts[i].strip()
        content = parts[i+1].strip() if i+1 < len(parts) else ""
        
        if not content and not category:
            continue
            
        # Ensure we have a category name
        if not category:
            category = 'Update'
            
        clean_text = clean_html_tags(content)
        
        # Generate a unique stable ID for frontend keying
        unique_id = f"{date_str.replace(' ', '_').replace(',', '')}-{index}"
        
        updates.append({
            'date': date_str,
            'type': category,
            'content_html': content,
            'content_text': clean_text,
            'link': link_href,
            'id': unique_id
        })
        index += 1
        
    return updates

def fetch_and_parse_feed(force_refresh=False):
    """Fetch and parse the BigQuery release notes Atom feed."""
    global cache
    
    # If cache exists and it's not a forced refresh, return cache
    if cache['data'] is not None and not force_refresh:
        return cache['data'], True
        
    try:
        req = urllib.request.Request(
            FEED_URL,
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityFeedReader/1.0'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
    except Exception as e:
        print(f"Error fetching feed from Google: {e}")
        # Return cache if available on error, otherwise raise
        if cache['data'] is not None:
            return cache['data'], False
        raise e

    try:
        root = ET.fromstring(xml_data)
        # Atom feed namespace
        namespace = {'atom': 'http://www.w3.org/2005/Atom'}
        
        all_updates = []
        for entry in root.findall('atom:entry', namespace):
            title_elem = entry.find('atom:title', namespace)
            link_elem = entry.find('atom:link[@rel="alternate"]', namespace)
            if link_elem is None:
                link_elem = entry.find('atom:link', namespace)
            content_elem = entry.find('atom:content', namespace)
            
            date_str = title_elem.text if title_elem is not None else "Unknown Date"
            link_href = link_elem.attrib.get('href', '') if link_elem is not None else ""
            html_content = content_elem.text if content_elem is not None else ""
            
            updates = parse_html_updates(html_content, date_str, link_href)
            all_updates.extend(updates)
            
        cache['data'] = all_updates
        return all_updates, True
    except Exception as e:
        print(f"Error parsing Atom feed: {e}")
        if cache['data'] is not None:
            return cache['data'], False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        updates, success = fetch_and_parse_feed(force_refresh)
        return jsonify({
            'status': 'success' if success else 'warning',
            'message': 'Feed loaded successfully' if success else 'Failed to fetch fresh feed, showing cached data',
            'count': len(updates),
            'updates': updates
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Failed to fetch and parse release notes: {str(e)}',
            'updates': []
        }), 500

if __name__ == '__main__':
    # Get port from environment or default to 5000
    port = int(os.environ.get('PORT', 5000))
    app.run(host='127.0.0.1', port=port, debug=True)
