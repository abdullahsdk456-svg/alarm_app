import os
from PIL import Image, ImageDraw

def create_alarm_icon(size, filename):
    # Create image with dark background #0b0f19
    img = Image.new('RGBA', (size, size), (11, 15, 25, 255))
    draw = ImageDraw.Draw(img)

    margin = size * 0.1
    center = size / 2
    radius = (size - 2 * margin) / 2

    # Outer cyan glow circle
    glow_color = (56, 189, 248, 80)
    for i in range(15, 0, -1):
        r = radius + i * (size / 100)
        draw.ellipse([center - r, center - r, center + r, center + r], outline=glow_color, width=2)

    # Main clock body circle #172033 with cyan border
    draw.ellipse([center - radius, center - radius, center + radius, center + radius],
                 fill=(23, 32, 51, 255), outline=(56, 189, 248, 255), width=int(size * 0.03))

    # Alarm bells at top left and top right
    bell_r = radius * 0.25
    bell1_center = (center - radius * 0.7, center - radius * 0.7)
    bell2_center = (center + radius * 0.7, center - radius * 0.7)
    
    draw.ellipse([bell1_center[0]-bell_r, bell1_center[1]-bell_r, bell1_center[0]+bell_r, bell1_center[1]+bell_r],
                 fill=(244, 63, 94, 255), outline=(56, 189, 248, 255), width=int(size * 0.02))
    draw.ellipse([bell2_center[0]-bell_r, bell2_center[1]-bell_r, bell2_center[0]+bell_r, bell2_center[1]+bell_r],
                 fill=(244, 63, 94, 255), outline=(56, 189, 248, 255), width=int(size * 0.02))

    # Clock Hands (Hour & Minute hands pointing to 10:10)
    hand_width = max(2, int(size * 0.035))
    # Center dot
    draw.ellipse([center - hand_width, center - hand_width, center + hand_width, center + hand_width],
                 fill=(248, 250, 252, 255))
    
    # Hour hand
    hour_end = (center - radius * 0.4, center - radius * 0.3)
    draw.line([center, center, hour_end[0], hour_end[1]], fill=(56, 189, 248, 255), width=hand_width)
    
    # Minute hand
    min_end = (center + radius * 0.5, center - radius * 0.4)
    draw.line([center, center, min_end[0], min_end[1]], fill=(244, 63, 94, 255), width=hand_width)

    img.save(filename, 'PNG')
    print(f"Saved {filename} ({size}x{size})")

create_alarm_icon(192, 'icon-192.png')
create_alarm_icon(512, 'icon-512.png')
