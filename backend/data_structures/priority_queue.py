"""
FinSight Custom Data Structure: Priority Queue (Max-Heap)
Used for prioritizing loan applications requiring high-risk manual review or urgent approval.
"""

class HeapItem:
    def __init__(self, item, priority):
        self.item = item
        self.priority = priority

class PriorityQueue:
    def __init__(self):
        self.heap = []

    def _parent(self, i):
        return (i - 1) // 2

    def _left_child(self, i):
        return 2 * i + 1

    def _right_child(self, i):
        return 2 * i + 2

    def _swap(self, i, j):
        self.heap[i], self.heap[j] = self.heap[j], self.heap[i]

    def _sift_up(self, i):
        while i > 0 and self.heap[i].priority > self.heap[self._parent(i)].priority:
            parent = self._parent(i)
            self._swap(i, parent)
            i = parent

    def _sift_down(self, i):
        max_idx = i
        left = self._left_child(i)
        if left < len(self.heap) and self.heap[left].priority > self.heap[max_idx].priority:
            max_idx = left

        right = self._right_child(i)
        if right < len(self.heap) and self.heap[right].priority > self.heap[max_idx].priority:
            max_idx = right

        if i != max_idx:
            self._swap(i, max_idx)
            self._sift_down(max_idx)

    def insert(self, item, priority):
        """Insert item with priority into max-heap."""
        node = HeapItem(item, priority)
        self.heap.append(node)
        self._sift_up(len(self.heap) - 1)

    def extract_max(self):
        """Remove and return the highest priority item."""
        if not self.heap:
            return None
        max_node = self.heap[0]
        last_node = self.heap.pop()
        if self.heap:
            self.heap[0] = last_node
            self._sift_down(0)
        return max_node.item

    def peek(self):
        """Return highest priority item without removing it."""
        if not self.heap:
            return None
        return self.heap[0].item

    def is_empty(self):
        return len(self.heap) == 0

    def to_list(self):
        """Return elements sorted by priority (without destroying heap)."""
        sorted_nodes = sorted(self.heap, key=lambda x: x.priority, reverse=True)
        return [{"priority": node.priority, "data": node.item} for node in sorted_nodes]

    def to_structure_dict(self):
        """Return heap array visualization format for rendering a tree UI."""
        return {
            "size": len(self.heap),
            "max_priority": self.heap[0].priority if self.heap else None,
            "heap_nodes": [
                {
                    "index": i,
                    "priority": node.priority,
                    "parent_index": self._parent(i) if i > 0 else None,
                    "left_child_index": self._left_child(i) if self._left_child(i) < len(self.heap) else None,
                    "right_child_index": self._right_child(i) if self._right_child(i) < len(self.heap) else None,
                    "data": node.item
                }
                for i, node in enumerate(self.heap)
            ]
        }
