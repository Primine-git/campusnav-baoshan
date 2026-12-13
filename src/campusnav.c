/* CampusNav: adjacency matrix + O(V^2) Dijkstra. Data distances are estimates. */
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_PLACES 64
#define NAME_LEN 80
#define INF (INT_MAX / 4)

typedef struct { int id; char name[NAME_LEN]; int x, y; } Place;
typedef struct { Place places[MAX_PLACES]; int weight[MAX_PLACES][MAX_PLACES]; int count; } Graph;

static void init_graph(Graph *g) {
    int i, j;
    memset(g, 0, sizeof(*g));
    for (i = 0; i < MAX_PLACES; i++)
        for (j = 0; j < MAX_PLACES; j++) g->weight[i][j] = i == j ? 0 : INF;
}

static int load_places(Graph *g, const char *path) {
    FILE *file = fopen(path, "r");
    char line[256], category[80];
    int id, x, y;
    if (!file) return 0;
    fgets(line, sizeof(line), file); /* CSV header */
    while (fgets(line, sizeof(line), file)) {
        if (g->count >= MAX_PLACES) { fclose(file); return 0; }
        if (sscanf(line, "%d,%79[^,],%d,%d,%79[^\r\n]", &id, g->places[g->count].name, &x, &y, category) != 5 ||
            id != g->count) { fclose(file); return 0; }
        g->places[g->count].id = id;
        g->places[g->count].x = x;
        g->places[g->count].y = y;
        g->count++;
    }
    fclose(file);
    return g->count > 0;
}

static int load_roads(Graph *g, const char *path) {
    FILE *file = fopen(path, "r");
    char line[128];
    int a, b, meters;
    if (!file) return 0;
    fgets(line, sizeof(line), file);
    while (fgets(line, sizeof(line), file)) {
        if (sscanf(line, "%d,%d,%d", &a, &b, &meters) != 3 ||
            a < 0 || b < 0 || a >= g->count || b >= g->count || a == b || meters <= 0) {
            fclose(file); return 0;
        }
        g->weight[a][b] = g->weight[b][a] = meters; /* undirected road */
    }
    fclose(file);
    return 1;
}

/* Returns 1 when reachable; path is written start to end. */
static int shortest_path(const Graph *g, int start, int end, int *path, int *length, int *meters) {
    int distance[MAX_PLACES], previous[MAX_PLACES], visited[MAX_PLACES] = {0};
    int reverse[MAX_PLACES], i, j, current, best, n = 0;
    if (start < 0 || end < 0 || start >= g->count || end >= g->count) return 0;
    for (i = 0; i < g->count; i++) { distance[i] = INF; previous[i] = -1; }
    distance[start] = 0;
    for (i = 0; i < g->count; i++) {
        current = -1; best = INF;
        for (j = 0; j < g->count; j++)
            if (!visited[j] && distance[j] < best) { best = distance[j]; current = j; }
        if (current == -1 || current == end) break;
        visited[current] = 1;
        for (j = 0; j < g->count; j++) {
            if (!visited[j] && g->weight[current][j] < INF &&
                distance[current] + g->weight[current][j] < distance[j]) {
                distance[j] = distance[current] + g->weight[current][j];
                previous[j] = current;
            }
        }
    }
    if (distance[end] == INF) return 0;
    for (current = end; current != -1; current = previous[current]) reverse[n++] = current;
    for (i = 0; i < n; i++) path[i] = reverse[n - i - 1];
    *length = n; *meters = distance[end];
    return 1;
}

int main(int argc, char **argv) {
    Graph graph;
    int path[MAX_PLACES], length, meters, i, start, end;
    const char *places = "data/places.csv", *roads = "data/roads.csv";
    init_graph(&graph);
    if (!load_places(&graph, places) || !load_roads(&graph, roads)) {
        fprintf(stderr, "Cannot load data. Run from the campusnav directory.\n"); return 1;
    }
    if (argc == 2 && strcmp(argv[1], "--list") == 0) {
        for (i = 0; i < graph.count; i++) printf("%d %s\n", i, graph.places[i].name);
        return 0;
    }
    if (argc != 3) {
        fprintf(stderr, "Usage: campusnav --list | campusnav START_ID END_ID\n"); return 2;
    }
    { char *tail;
      start = (int)strtol(argv[1], &tail, 10);
      if (*tail) { fprintf(stderr, "Start ID must be an integer.\n"); return 2; }
      end = (int)strtol(argv[2], &tail, 10);
      if (*tail) { fprintf(stderr, "End ID must be an integer.\n"); return 2; }
    }
    if (!shortest_path(&graph, start, end, path, &length, &meters)) {
        fprintf(stderr, "Invalid location or no route.\n"); return 3;
    }
    printf("Estimated distance: %d m\nRoute: ", meters);
    for (i = 0; i < length; i++) printf("%s%s", i ? " -> " : "", graph.places[path[i]].name);
    putchar('\n');
    return 0;
}
