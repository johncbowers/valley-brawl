from PIL import Image
raw = open('artifacts/clip.rgb', 'rb').read(); n = 480 * 270 * 3
ims = [Image.frombytes('RGB', (480, 270), raw[i:i + n]) for i in range(0, len(raw), n)]
sample = Image.new('RGB', (480, 270 * 6)); [sample.paste(ims[int(k * (len(ims) - 1) / 5)], (0, 270 * k)) for k in range(6)]
pal = sample.quantize(255, dither=0)
ims = [i.quantize(palette=pal, dither=0).resize((960, 540), 0) for i in ims]
ims[0].save('artifacts/look.gif', save_all=True, append_images=ims[1:], duration=67, loop=0, optimize=False)
