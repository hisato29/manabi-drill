import sys; from PIL import Image
out, w, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; c = min(5, len(fs)); W = Image.new('RGB', (c*w, -(-len(fs)//c)*w), (24, 28, 48))
for i, f in enumerate(fs):
    try: m = Image.open(f).convert('RGBA').resize((w, w)); W.paste(m, (i % c*w, i//c*w), m)
    except FileNotFoundError: print('なし', f)
W.save(out)
