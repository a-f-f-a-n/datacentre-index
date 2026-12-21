"""Accent-insensitive search with single edit fallback on alphabetic words."""
from collections import defaultdict
from bisect import bisect_left, bisect_right
from functools import cached_property
from unicodedata import normalize, combining
import re


def fold(text):
    return "".join(c for c in normalize("NFKD", text.casefold()) if not combining(c))


def near(a, b):
    if len(a) > len(b):
        a,b = b,a
    if len(b)-len(a)>1:
        return False
    i = next((j for j,c in enumerate(a) if c!=b[j]), len(a))
    if i==len(a):
        return True
    if len(a)!=len(b):
        return a[i:]==b[i+1:]
    return a[i+1:]==b[i+1:] or (a[i:i+2]==b[i:i+2][::-1] and a[i+2:]==b[i+2:])


class Catalogue:
    def __init__(self, rows, links):
        self.rows = rows
        self.projects = [row for row,_ in rows]
        self.regions = sorted({row["region"] for row in self.projects})
        self.statuses = sorted({row["last_reported_status"] for row in self.projects})
        self.tiles = {}
        self.firms = defaultdict(set)
        self.words = defaultdict(lambda: defaultdict(set))
        for project,company in links:
            self.firms[company].add(project)
        for row,text in rows:
            for word in set(re.findall(r"[^\W\d_]{3,}", text)):
                self.words[len(word)][word].add(row["id"])
        self.names = sorted(self.firms)
        self.labels = {name:fold(name) for name in self.names}
        for firm,ids in self.firms.items():
            for word in re.findall(r"[^\W\d_]{3,}",fold(firm)):
                self.words[len(word)][word].update(ids)

    @cached_property
    def longitudes(self):
        return sorted((row["longitude"],i) for i,(row,_) in enumerate(self.rows)
                      if row["longitude"] is not None)

    def window(self, west, east):
        points = self.longitudes
        start = bisect_left(points,(west,))
        end = bisect_right(points,(east,len(self.rows)))
        # A broad window is cheaper to scan than sorting most of the catalogue.
        if end-start > len(points)//3:
            return self.rows
        return (self.rows[i] for i in sorted(i for _,i in points[start:end]))

    def approximate(self, term):
        ids = set()
        if 4<=len(term)<=40 and term.isalpha():
            for size in range(len(term)-1,len(term)+2):
                for word,projects in self.words.get(size,{}).items():
                    if near(term,word):
                        ids.update(projects)
        return ids
