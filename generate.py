from PIL import Image, ImageDraw
import xml.etree.ElementTree as ET

# 全局变量：易于修改
A = 20  # 纵向等分点数（即画 A-1 条横线）
B = 1  # 横向等分点数（即画 B-1 条竖线）

# 基准尺寸和边框宽度
BASE_SIZE = 3000
BORDER_WIDTH = 4

def draw_grid_image():
    # 计算实际宽高，确保网格单元为正方形
    if A > B:
        HEIGHT = BASE_SIZE
        WIDTH = int(BASE_SIZE * B / A)
    else:
        WIDTH = BASE_SIZE
        HEIGHT = int(BASE_SIZE * A / B)
    
    # 创建透明背景图片
    img = Image.new('RGBA', (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 绘制边框
    draw.rectangle(
        [(0, 0), (WIDTH - 1, HEIGHT - 1)],
        outline=(0, 0, 0, 255),
        width=BORDER_WIDTH
    )

    # 绘制横向线 (纵向等分点)
    for i in range(1, A):
        y = int((i * HEIGHT) / A)
        draw.line(
            [(0, y), (WIDTH, y)],
            fill=(0, 0, 0, 255),
            width=BORDER_WIDTH
        )

    # 绘制竖向线 (横向等分点)
    for i in range(1, B):
        x = int((i * WIDTH) / B)
        draw.line(
            [(x, 0), (x, HEIGHT)],
            fill=(0, 0, 0, 255),
            width=BORDER_WIDTH
        )

    # 生成包含横竖等分比的文件名
    filename = f'grid_{B}x{A}.png'
    
    # 保存为PNG文件
    img.save(filename)
    print(f"图片已保存为: {filename}")
    
    # 生成SVG文件
    generate_svg(WIDTH, HEIGHT)

def generate_svg(width, height):
    # 创建SVG根元素
    svg = ET.Element('svg', {
        'xmlns': 'http://www.w3.org/2000/svg',
        'width': str(width),
        'height': str(height),
        'viewBox': f'0 0 {width} {height}'
    })
    
    # 绘制边框
    ET.SubElement(svg, 'rect', {
        'x': '0',
        'y': '0',
        'width': str(width),
        'height': str(height),
        'fill': 'none',
        'stroke': 'black',
        'stroke-width': str(BORDER_WIDTH)
    })
    
    # 绘制横向线 (纵向等分点)
    for i in range(1, A):
        y = int((i * height) / A)
        ET.SubElement(svg, 'line', {
            'x1': '0',
            'y1': str(y),
            'x2': str(width),
            'y2': str(y),
            'stroke': 'black',
            'stroke-width': str(BORDER_WIDTH)
        })
    
    # 绘制竖向线 (横向等分点)
    for i in range(1, B):
        x = int((i * width) / B)
        ET.SubElement(svg, 'line', {
            'x1': str(x),
            'y1': '0',
            'x2': str(x),
            'y2': str(height),
            'stroke': 'black',
            'stroke-width': str(BORDER_WIDTH)
        })
    
    # 生成文件名并保存
    filename = f'grid_{B}x{A}.svg'
    tree = ET.ElementTree(svg)
    tree.write(filename, encoding='utf-8', xml_declaration=True)
    print(f"图片已保存为: {filename}")

if __name__ == '__main__':
    draw_grid_image()
