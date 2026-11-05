"""
FinSight Custom Data Structure: Singly Linked List
Used for tracking chronological customer loan history and repayment records.
"""

class ListNode:
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    def __init__(self):
        self.head = None
        self.tail = None
        self.size = 0

    def append(self, data):
        """Append node to the end of the list."""
        new_node = ListNode(data)
        if not self.head:
            self.head = new_node
            self.tail = new_node
        else:
            self.tail.next = new_node
            self.tail = new_node
        self.size += 1

    def search(self, key_name, key_val):
        """Search for a node where data[key_name] == key_val."""
        curr = self.head
        while curr:
            if isinstance(curr.data, dict) and curr.data.get(key_name) == key_val:
                return curr.data
            elif hasattr(curr.data, key_name) and getattr(curr.data, key_name) == key_val:
                return curr.data
            curr = curr.next
        return None

    def delete(self, key_name, key_val):
        """Delete first node where data[key_name] == key_val."""
        curr = self.head
        prev = None

        while curr:
            val = curr.data.get(key_name) if isinstance(curr.data, dict) else getattr(curr.data, key_name, None)
            if val == key_val:
                if prev:
                    prev.next = curr.next
                    if curr == self.tail:
                        self.tail = prev
                else:
                    self.head = curr.next
                    if self.head is None:
                        self.tail = None
                self.size -= 1
                return True
            prev = curr
            curr = curr.next
        return False

    def to_list(self):
        """Return list of all data elements."""
        result = []
        curr = self.head
        while curr:
            result.append(curr.data)
            curr = curr.next
        return result

    def to_structure_dict(self):
        """Return detailed node list with pointers for visual rendering."""
        nodes = []
        curr = self.head
        idx = 0
        while curr:
            nodes.append({
                "index": idx,
                "data": curr.data,
                "has_next": curr.next is not None
            })
            curr = curr.next
            idx += 1
        return {
            "size": self.size,
            "head": self.head.data if self.head else None,
            "tail": self.tail.data if self.tail else None,
            "nodes": nodes
        }
