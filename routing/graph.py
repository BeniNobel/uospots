import json
import math
from dataclasses import dataclass
from pathlib import Path


EARTH_RADIUS = 6371008.8
MAX_ORIGIN_SNAP_METRES = 30


@dataclass(frozen=True)
class Snap:
    edge_index: int
    fraction: float
    gap_m: float
    latitude: float
    longitude: float


@dataclass
class Graph:
    bounds: dict[str, float]
    nodes: list[tuple[float, float]]
    edges: list[tuple[int, int, float, int]]
    targets: dict[str, list[tuple[int, float, float, float, float]]]
    adjacency: list[list[tuple[int, float]]]


def load_graph_data(data: dict) -> Graph:

    if data.get("schema_version") != 1:
        raise ValueError("Unsupported walking graph version")

    nodes = [tuple(node) for node in data["nodes"]]
    edges = [tuple(edge) for edge in data["edges"]]
    adjacency = [[] for _ in nodes]

    for a, b, length, _way_id in edges:
        if not (0 <= a < len(nodes) and 0 <= b < len(nodes)):
            raise ValueError("Walking graph has an invalid node index")
        if length <= 0:
            raise ValueError("Walking graph has an invalid edge length")

        adjacency[a].append((b, length))
        adjacency[b].append((a, length))

    targets = {}

    for code, building_targets in data["targets"].items():
        targets[code] = [tuple(target) for target in building_targets]

        for edge_index, fraction, gap, _lat, _lon in targets[code]:
            if not 0 <= edge_index < len(edges):
                raise ValueError(f"{code} has an invalid target edge")
            if not 0 <= fraction <= 1 or not 0 <= gap <= 30:
                raise ValueError(f"{code} has an invalid target snap")

    return Graph(
        bounds=data["bounds"],
        nodes=nodes,
        edges=edges,
        targets=targets,
        adjacency=adjacency,
    )


def load_graph(path: Path) -> Graph:
    return load_graph_data(json.loads(path.read_text()))


def project_to_segment(point, first, second):
    latitude, longitude = point
    scale_x = EARTH_RADIUS * math.cos(math.radians(latitude)) * math.pi / 180
    scale_y = EARTH_RADIUS * math.pi / 180

    ax = (first[1] - longitude) * scale_x
    ay = (first[0] - latitude) * scale_y
    bx = (second[1] - longitude) * scale_x
    by = (second[0] - latitude) * scale_y

    dx = bx - ax
    dy = by - ay
    length_squared = dx * dx + dy * dy

    fraction = (
        max(0, min(1, -(ax * dx + ay * dy) / length_squared))
        if length_squared
        else 0
    )
    gap = math.hypot(ax + fraction * dx, ay + fraction * dy)

    return fraction, gap


def snap_origin(graph: Graph, latitude: float, longitude: float) -> Snap | None:
    bounds = graph.bounds

    if not (
        bounds["minlat"] <= latitude <= bounds["maxlat"]
        and bounds["minlon"] <= longitude <= bounds["maxlon"]
    ):
        return None

    nearest = None

    for index, (a, b, _length, _way_id) in enumerate(graph.edges):
        fraction, gap = project_to_segment(
            (latitude, longitude),
            graph.nodes[a],
            graph.nodes[b],
        )

        if nearest is None or gap < nearest.gap_m:
            nearest = Snap(index, fraction, gap, latitude, longitude)

    if nearest is None or nearest.gap_m > MAX_ORIGIN_SNAP_METRES:
        return None

    return nearest