# build_mockup.py: inlines fonts, the bouquet still and sprites.js into one mockup HTML file
import base64, glob, os, sys                                     # standard library only
here = os.path.dirname(os.path.abspath(__file__))                # this folder
fonts = sys.argv[1] if len(sys.argv) > 1 else "/tmp/fonts"       # where the fontsource packages were unpacked
b64 = lambda p: base64.b64encode(open(p, "rb").read()).decode()  # file -> base64 text
silk = glob.glob(f"{fonts}/*silkscreen*/files/silkscreen-latin-400-normal.woff2")[0]       # pixel font
mono = glob.glob(f"{fonts}/*jetbrains*/files/jetbrains-mono-latin-400-normal.woff2")[0]    # mono regular
monob = glob.glob(f"{fonts}/*jetbrains*/files/jetbrains-mono-latin-700-normal.woff2")[0]   # mono bold
src = open(os.path.join(here, "mockup.src.html")).read()         # template
sprites = open(os.path.join(here, "..", "assets", "sprites.js")).read()  # pixel data
out = (src.replace("__SILK__", b64(silk))                        # embed the pixel font
          .replace("__MONOB__", b64(monob))                      # embed bold mono (before regular, shared prefix)
          .replace("__MONO__", b64(mono))                        # embed regular mono
          .replace("__BQ__", b64(os.path.join(here, "bouquet-still.png")))  # embed the bouquet still
          .replace("__SPRITES__", sprites))                      # inline the sprites
for t in ["lily", "rose", "tulip", "daisy", "sunflower"]:        # each flower thumbnail
    out = out.replace(f"__T_{t}__", b64(os.path.join(here, f"thumb-{t}.png")))  # embed it
open(os.path.join(here, "Gifted Mockup.html"), "w").write(out)   # write the finished mockup
print("built Gifted Mockup.html")                                # done
