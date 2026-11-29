import heapq
import math

from graph import Graph, Snap


def shortest_paths(graph: Graph, origin: Snap) -> list[float]:
    a, b, length, _way_id = graph.edges[origin.edge_index]
    distances = [math.inf] * len(graph.nodes)

    distances[a] = origin.gap_m + origin.fraction * length
    distances[b] = origin.gap_m + (1 - origin.fraction) * length

    queue = [(distances[a], a), (distances[b], b)]
    heapq.heapify(queue)

    while queue:
        distance, node = heapq.heappop(queue)

        if distance != distances[node]:
            continue

        for neighbour, edge_length in graph.adjacency[node]:
            candidate = distance + edge_length

            if candidate < distances[neighbour]:
                distances[neighbour] = candidate
                heapq.heappush(queue, (candidate, neighbour))

    return distances


def distance_to_target(
    graph: Graph,
    origin: Snap,
    target: tuple[int, float, float, float, float],
    distances: list[float],
) -> float:
    edge_index, fraction, gap_m, latitude, longitude = target
    a, b, length, _way_id = graph.edges[edge_index]

    if origin.latitude == latitude and origin.longitude == longitude:
        return 0.0

    distance = gap_m + min(
        distances[a] + fraction * length,
        distances[b] + (1 - fraction) * length,
    )

    # A direct segment path can be shorter than going through an endpoint.
    if origin.edge_index == edge_index:
        distance = min(
            distance,
            origin.gap_m
            + gap_m
            + abs(origin.fraction - fraction) * length,
        )

    return distance


def building_distances(
    graph: Graph,
    origin: Snap,
) -> dict[str, float]:
    distances = shortest_paths(graph, origin)
    result = {}

    for code, targets in graph.targets.items():
        if not targets:
            continue

        distance = min(
            distance_to_target(graph, origin, target, distances)
            for target in targets
        )

        if math.isfinite(distance):
            result[code] = distance

    return result