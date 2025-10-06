from PIL import Image, ImageDraw

# 全局变量：易于修改
A = 9  # 纵向等分点数（即画 A-1 条横线）
B = 4  # 横向等分点数（即画 B-1 条竖线）

# 图片尺寸和边框宽度
WIDTH = 3000
HEIGHT = 3000
BORDER_WIDTH = 8

def draw_grid_image():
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

if __name__ == '__main__':
    draw_grid_image()
