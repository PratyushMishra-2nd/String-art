# Writes the test portraits (Mona Lisa, Mae Jemison, Sally Ride, Abraham Lincoln; all public domain, sources in council/1-speed.md): grey and care, 256 by 256 raw bytes each.
# Needs the research folder council/lab/speed. Usage: python bench/faces.py council/lab/speed
import sys, os; os.environ['BG'] = '.45'; sys.path.insert(0, sys.argv[1] + '/src'); from lik import *
out = Path(__file__).parent / 'faces'
for name, photo_name in {'mona': 'mona2', 'jemison': 'jemison', 'ride': 'ride', 'lincoln': 'lincoln'}.items():
    (photo(photo_name, 256)[0] * 255).round().byte().cpu().numpy().tofile(out / f'{name}.grey'); (out / f'{name}.care').write_bytes((L / f'out/{photo_name}R_256.we').read_bytes())
