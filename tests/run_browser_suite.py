"""Run all existing local browser suites as separate processes; no user data."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
paths=["tests/browser_acceptance.py","projects/bookstore/tests/browser_acceptance.py","projects/semiconductor/tests/browser_acceptance.py","projects/semiconductor/tests/stock_browser_acceptance.py","projects/text-analysis/tests/browser_acceptance.py"]
failed=[]
for p in paths:
    print("\n=== "+p+" ===",flush=True)
    if subprocess.call([sys.executable,str(root/p)],cwd=root)!=0:failed.append(p)
print(f"\nBrowser suites: {len(paths)-len(failed)}/{len(paths)} passed")
if failed:print("Failed:",*failed,sep="\n");sys.exit(1)
