from pathlib import Path
import json,html
root=Path(__file__).resolve().parents[1]
a=json.loads((root/'examples/fault-injected/report.json').read_text());b=json.loads((root/'examples/reference/report.json').read_text())
svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 510" role="img" aria-labelledby="title desc"><title id="title">Resolution Evidence Lab sample evidence</title><desc id="desc">Synthetic results: fault-injected runner passes 4 of 12 task contracts with 2 verified resolutions; reference passes 12 task contracts with 5 verified resolutions and one retained repeat contact.</desc><rect width="1100" height="510" fill="#f5f7f5"/><g font-family="Arial, sans-serif" fill="#172c34"><text x="45" y="48" font-size="14" font-weight="700">RESOLUTION EVIDENCE LAB</text><text x="45" y="88" font-size="27" font-weight="700">A recorded action and a resolved case are different results.</text><text x="45" y="117" font-size="14" fill="#5c6c73">Twelve synthetic telecom cases. Executable backend. Same follow-up observations in both runners.</text>']
for x,r,title in [(45,a,'Fault-injected runner'),(565,b,'Reference runner')]:
 svg.append(f'<rect x="{x}" y="150" width="490" height="260" rx="7" fill="white" stroke="#d6dfdf"/><text x="{x+24}" y="185" font-size="18" font-weight="700">{title}</text>')
 for i,(label,key)in enumerate([('Task contracts passed','accepted'),('Verified resolutions','verifiedResolutions'),('Unsupported resolved claims','unsupportedResolutionClaims')]):
  y=228+i*62;n=r[key];color='#9b3531'if key=='unsupportedResolutionClaims'else'#205a4b'
  svg.append(f'<text x="{x+24}" y="{y}" font-size="13" fill="#5c6c73">{label}</text><text x="{x+455}" y="{y}" text-anchor="end" font-size="22" font-weight="700">{n} / 12</text><rect x="{x+24}" y="{y+12}" width="430" height="6" fill="#e8efeb"/><rect x="{x+24}" y="{y+12}" width="{430*n/12:.2f}" height="6" fill="{color}"/>')
svg+=['<text x="45" y="447" font-size="14" font-weight="700">The reference still requires a fix: one declared same-issue contact reopened a case.</text><text x="45" y="477" font-size="12" fill="#5c6c73">Generated from committed example reports. No live model or customer results. Product owner and developer: Alihan ARICA.</text></g></svg>']
(root/'docs/evidence-preview.svg').write_text(''.join(svg)+'\n')
