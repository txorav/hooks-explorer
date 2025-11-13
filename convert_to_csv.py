import csv
import re

def parse_hooks_from_md(file_path):
    """Parse hooks from markdown file and extract id, hook, and category."""
    hooks = []
    current_category = ""
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Define category mappings based on hook ranges
    category_ranges = {
        (1, 1000): "Curiosity",
        (1001, 2000): "Problem-Solving",
        (2001, 3000): "List-Based",
        (3001, 4000): "Storytelling",
        (4001, 5000): "Bold/Controversial"
    }
    
    # Pattern to match numbered hooks: "1. Hook text" or "1001. Hook text"
    pattern = r'^(\d+)\.\s+(.+)$'
    
    lines = content.split('\n')
    
    for line in lines:
        line = line.strip()
        match = re.match(pattern, line)
        
        if match:
            hook_id = int(match.group(1))
            hook_text = match.group(2).strip()
            
            # Skip placeholder lines with ranges like "1041–2000"
            if '–' in hook_text or '*(999 more' in hook_text or '*(Vary' in hook_text:
                continue
            
            # Determine category based on hook_id
            category = ""
            for (start, end), cat_name in category_ranges.items():
                if start <= hook_id <= end:
                    category = cat_name
                    break
            
            hooks.append({
                'id': hook_id,
                'hook': hook_text,
                'category': category
            })
    
    return hooks

def write_to_csv(hooks, output_file):
    """Write hooks to CSV file."""
    with open(output_file, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['id', 'hook', 'category'])
        writer.writeheader()
        writer.writerows(hooks)

def main():
    input_file = 'hooks.md'
    output_file = 'hooks.csv'
    
    print(f"Reading hooks from {input_file}...")
    hooks = parse_hooks_from_md(input_file)
    
    print(f"Found {len(hooks)} hooks")
    print(f"Writing to {output_file}...")
    write_to_csv(hooks, output_file)
    
    print(f"✓ Successfully converted to {output_file}")
    
    # Print summary by category
    print("\nSummary by category:")
    categories = {}
    for hook in hooks:
        cat = hook['category']
        categories[cat] = categories.get(cat, 0) + 1
    
    for cat, count in sorted(categories.items()):
        print(f"  {cat}: {count} hooks")

if __name__ == "__main__":
    main()
