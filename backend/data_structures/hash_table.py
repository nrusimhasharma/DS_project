"""
FinSight Custom Data Structure: Hash Table
Uses separate chaining for collision resolution.
Provides O(1) average time complexity for Customer and Loan lookups.
"""

class HashNode:
    def __init__(self, key, value):
        self.key = key
        self.value = value
        self.next = None

class HashTable:
    def __init__(self, capacity=31):
        self.capacity = capacity
        self.size = 0
        self.buckets = [None] * self.capacity

    def _hash(self, key):
        """Custom hash function using djb2 algorithm for strings or modulo for ints."""
        if isinstance(key, int):
            return key % self.capacity
        
        hash_val = 5381
        for char in str(key):
            hash_val = ((hash_val << 5) + hash_val) + ord(char)
        return hash_val % self.capacity

    def insert(self, key, value):
        """Insert or update a key-value pair."""
        index = self._hash(key)
        head = self.buckets[index]

        # Check if key already exists, update value
        curr = head
        while curr:
            if curr.key == key:
                curr.value = value
                return False  # Updated
            curr = curr.next

        # Key does not exist, insert at head
        new_node = HashNode(key, value)
        new_node.next = head
        self.buckets[index] = new_node
        self.size += 1
        return True  # Inserted new

    def search(self, key):
        """Search for a value by key. Returns value or None."""
        index = self._hash(key)
        curr = self.buckets[index]
        while curr:
            if curr.key == key:
                return curr.value
            curr = curr.next
        return None

    def delete(self, key):
        """Delete a key-value pair. Returns True if deleted, False if not found."""
        index = self._hash(key)
        curr = self.buckets[index]
        prev = None

        while curr:
            if curr.key == key:
                if prev:
                    prev.next = curr.next
                else:
                    self.buckets[index] = curr.next
                self.size -= 1
                return True
            prev = curr
            curr = curr.next
        return False

    def get_all(self):
        """Return all items as a list of dicts."""
        items = []
        for bucket in self.buckets:
            curr = bucket
            while curr:
                items.append({"key": curr.key, "value": curr.value})
                curr = curr.next
        return items

    def to_structure_dict(self):
        """Return full bucket representation for UI visualization."""
        structure = []
        for i, bucket in enumerate(self.buckets):
            chain = []
            curr = bucket
            while curr:
                chain.append({"key": curr.key, "value": curr.value})
                curr = curr.next
            structure.append({"bucket_index": i, "chain": chain})
        return {
            "capacity": self.capacity,
            "total_items": self.size,
            "load_factor": round(self.size / self.capacity, 2),
            "buckets": structure
        }
