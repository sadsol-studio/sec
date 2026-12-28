__sadsol_charts = []
def plot(points, kind="scatter", title="", xlabel="", ylabel=""):
    from itertools import islice
    import math
    if kind not in ("scatter", "line", "bar"):
        raise ValueError("kind must be scatter, line, or bar")
    if len(__sadsol_charts) >= 6:
        raise ValueError("At most 6 charts per run")
    rows = [(float(x), float(y)) for x, y in islice(points, 201)]
    if not rows or len(rows) > 200:
        raise ValueError("Provide 1 to 200 points")
    if any(not math.isfinite(v) or abs(v)>1e12 for row in rows for v in row):
        raise ValueError("Plot values must be finite and within ±1e12")
    __sadsol_charts.append(dict(kind=kind, title=str(title)[:120],
                              xlabel=str(xlabel)[:60], ylabel=str(ylabel)[:60],
                              points=rows))

def histogram(values, bins=10, title="", xlabel="", ylabel="Count"):
    from itertools import islice
    import math
    if not isinstance(bins, int) or not 1 <= bins <= 40:
        raise ValueError("bins must be an integer from 1 to 40")
    data = [float(v) for v in islice(values, 10001)]
    if not data or len(data)>10000 or any(not math.isfinite(v) or abs(v)>1e12 for v in data):
        raise ValueError("Provide 1 to 10000 finite values within ±1e12")
    lo, hi = min(data), max(data)
    if lo == hi:
        lo -= 0.5
        hi += 0.5
    width = (hi-lo)/bins
    counts = [0]*bins
    for v in data:
        counts[min(bins-1, max(0, int((v-lo)/width)))] += 1
    plot([(lo+(i+0.5)*width, count) for i, count in enumerate(counts)],
         kind="bar", title=title, xlabel=xlabel, ylabel=ylabel)
