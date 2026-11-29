import json
import secrets

from fastapi import FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field
from workers import asgi

from dijkstra import building_distances
from graph import Graph, load_graph_data, snap_origin


GRAPH_KEY = "fall-2026/walking-graph.json"
graph_cache: Graph | None = None

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
Default = asgi.entrypoint(app)


class RouteRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


async def get_graph(env) -> Graph:
    global graph_cache

    if graph_cache is not None:
        return graph_cache

    obj = await env.WALKING_GRAPH_BUCKET.get(GRAPH_KEY)

    if obj is None:
        raise HTTPException(status_code=503, detail="Walking graph unavailable")

    data = json.loads(await obj.text())
    graph_cache = load_graph_data(data)
    return graph_cache


@app.post("/route")
async def route(
    request: RouteRequest,
    http_request: Request,
    authorization: str | None = Header(default=None),
):
    env = http_request.scope["env"]
    token = getattr(env, "UOSPOTS_ROUTING_TOKEN", None)

    if not token:
        raise HTTPException(status_code=503, detail="Routing not configured")

    expected = f"Bearer {token}"

    if not secrets.compare_digest(authorization or "", expected):
        raise HTTPException(status_code=401, detail="Unauthorized")

    graph = await get_graph(env)
    origin = snap_origin(graph, request.latitude, request.longitude)

    if origin is None:
        return {"kind": "unavailable", "reason": "outside-network"}

    distances = building_distances(graph, origin)

    if not distances:
        return {"kind": "unavailable", "reason": "no-route"}

    return {
        "kind": "routed",
        "distancesMeters": distances,
    }