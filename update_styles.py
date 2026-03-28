#!/usr/bin/env python3
import os
import re
from pathlib import Path

# Color scheme replacements
replacements = [
    # Title gradients
    (r'bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent', 
     'bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent'),
    
    # Button gradients
    (r'bg-gradient-to-r from-indigo-600 to-purple-600\s+text-white', 
     'bg-gradient-to-r from-cyan-600 to-blue-600 text-white'),
    (r'from-indigo-700 to-purple-700', 
     'from-cyan-700 to-blue-700'),
    
    # Card backgrounds - white to dark card
    (r'bg-white\s+p-\d+\s+rounded-\w+\s+shadow-\w+\s+border',
     'card'),
    (r'bg-white\s+rounded-\w+\s+shadow-\w+\s+p-\d+\s+border',
     'card'),
    (r'bg-white\s+p-\d+\s+rounded-\w+\s+shadow-\w+\s+border border-gray-100',
     'card'),
    
    # Input styling
    (r'px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-colors',
     'form-input'),
    
    # Text colors
    (r"text-gray-600(?!\d)", 'text-gray-400'),
    (r"text-gray-500(?!\d)", 'text-gray-400'),
    (r"text-gray-700(?!\d)", 'text-gray-300'),
    (r"text-gray-900(?!\d)", 'text-white'),
    (r"text-gray-800(?!\d)", 'text-gray-200'),
    
    # Background colors in various contexts
    (r'bg-gray-50', 'bg-slate-900/50'),
    (r'bg-gray-100', 'bg-slate-800/50'),
]

def update_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        original_content = content
        
        for pattern, replacement in replacements:
            content = re.sub(pattern, replacement, content)
        
        if content != original_content:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"✓ Updated: {filepath}")
            return True
        return False
    except Exception as e:
        print(f"✗ Error updating {filepath}: {e}")
        return False

def main():
    pages_dir = Path("src/pages")
    updated_count = 0
    
    for jsx_file in pages_dir.glob("*.jsx"):
        if update_file(jsx_file):
            updated_count += 1
    
    print(f"\n✓ Updated {updated_count} files")

if __name__ == "__main__":
    main()
