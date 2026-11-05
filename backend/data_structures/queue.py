"""
FinSight Custom Data Structure: Queue (FIFO)
Used for incoming loan application processing queue.
"""

class QueueNode:
    def __init__(self, data):
        self.data = data
        self.next = None

class Queue:
    def __init__(self):
        self.front = None
        self.rear = None
        self.size = 0

    def enqueue(self, item):
        """Add item to the rear of the queue."""
        new_node = QueueNode(item)
        if self.is_empty():
            self.front = new_node
            self.rear = new_node
        else:
            self.rear.next = new_node
            self.rear = new_node
        self.size += 1

    def dequeue(self):
        """Remove and return item from the front of the queue."""
        if self.is_empty():
            return None
        temp = self.front
        self.front = self.front.next
        if self.front is None:
            self.rear = None
        self.size -= 1
        return temp.data

    def peek(self):
        """Return front item without removing it."""
        if self.is_empty():
            return None
        return self.front.data

    def is_empty(self):
        return self.front is None

    def to_list(self):
        """Return queue items from front to rear."""
        items = []
        curr = self.front
        while curr:
            items.append(curr.data)
            curr = curr.next
        return items

    def to_structure_dict(self):
        """Return visual structure of the queue."""
        items = []
        curr = self.front
        pos = 0
        while curr:
            items.append({
                "position": pos,
                "is_front": curr == self.front,
                "is_rear": curr == self.rear,
                "data": curr.data
            })
            curr = curr.next
            pos += 1
        return {
            "size": self.size,
            "front": self.front.data if self.front else None,
            "rear": self.rear.data if self.rear else None,
            "elements": items
        }
