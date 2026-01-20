#!/usr/bin/env python3
"""
精灵图帧数分析工具
用法: python3 tools/analyze_spritesheet.py <sprite_path> <frame_width> <frame_height>
示例: python3 tools/analyze_spritesheet.py assets/sprites/player.png 100 100
"""

import sys
from PIL import Image

def analyze_spritesheet(image_path, frame_width, frame_height):
    img = Image.open(image_path)
    img_width, img_height = img.size

    cols = img_width // frame_width
    rows = img_height // frame_height

    print(f"精灵图: {image_path}")
    print(f"尺寸: {img_width}x{img_height}")
    print(f"网格: {cols}列 x {rows}行")
    print(f"每帧: {frame_width}x{frame_height}")
    print("=" * 60)

    for row in range(rows):
        valid_frames = []
        for col in range(cols):
            x_start = col * frame_width
            y_start = row * frame_height
            frame = img.crop((x_start, y_start,
                            x_start + frame_width,
                            y_start + frame_height))

            bbox = frame.getbbox()
            if bbox:
                valid_frames.append(col)

        if valid_frames:
            start_frame = row * cols + min(valid_frames)
            end_frame = row * cols + max(valid_frames)
            print(f"第{row+1}行: 帧 {start_frame:2d}-{end_frame:2d} "
                  f"(列 {min(valid_frames)}-{max(valid_frames)}, "
                  f"共 {len(valid_frames)} 帧)")
        else:
            print(f"第{row+1}行: 空")

if __name__ == "__main__":
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(1)

    image_path = sys.argv[1]
    frame_width = int(sys.argv[2])
    frame_height = int(sys.argv[3])

    analyze_spritesheet(image_path, frame_width, frame_height)
