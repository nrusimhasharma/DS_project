"""
FinSight Custom Data Structure: Binary Search Tree (BST)
Used for indexing and searching customers by Credit Score.
"""

class BSTNode:
    def __init__(self, key, data):
        self.key = key  # Credit Score (e.g. 750)
        self.data = data  # Customer data or customer_id
        self.left = None
        self.right = None

class BinarySearchTree:
    def __init__(self):
        self.root = None
        self.size = 0

    def insert(self, key, data):
        """Insert a key (credit score) and associated customer data into the BST."""
        new_node = BSTNode(key, data)
        if not self.root:
            self.root = new_node
            self.size += 1
            return True
        
        curr = self.root
        while True:
            if key < curr.key:
                if curr.left is None:
                    curr.left = new_node
                    self.size += 1
                    return True
                curr = curr.left
            elif key > curr.key:
                if curr.right is None:
                    curr.right = new_node
                    self.size += 1
                    return True
                curr = curr.right
            else:
                # Key already exists, append/update data list
                if isinstance(curr.data, list):
                    curr.data.append(data)
                else:
                    curr.data = [curr.data, data]
                return False

    def search(self, key):
        """Search for nodes with key (credit score). Returns node data or None."""
        curr = self.root
        while curr:
            if key == curr.key:
                return curr.data
            elif key < curr.key:
                curr = curr.left
            else:
                curr = curr.right
        return None

    def inorder(self):
        """Return in-order traversal (sorted by credit score ascending)."""
        result = []
        def _inorder(node):
            if node:
                _inorder(node.left)
                result.append({"credit_score": node.key, "customer": node.data})
                _inorder(node.right)
        _inorder(self.root)
        return result

    def _min_value_node(self, node):
        current = node
        while current.left is not None:
            current = current.left
        return current

    def delete(self, key):
        """Delete key from BST. Returns True if deleted."""
        def _delete_node(root, key):
            if root is None:
                return root, False

            deleted = False
            if key < root.key:
                root.left, deleted = _delete_node(root.left, key)
            elif key > root.key:
                root.right, deleted = _delete_node(root.right, key)
            else:
                deleted = True
                # Node with only one child or no child
                if root.left is None:
                    return root.right, True
                elif root.right is None:
                    return root.left, True

                # Node with two children: Get in-order successor
                temp = self._min_value_node(root.right)
                root.key = temp.key
                root.data = temp.data
                root.right, _ = _delete_node(root.right, temp.key)

            return root, deleted

        self.root, was_deleted = _delete_node(self.root, key)
        if was_deleted:
            self.size -= 1
        return was_deleted

    def to_tree_dict(self):
        """Convert tree structure into a JSON-friendly nested dict for UI visualization."""
        def _node_to_dict(node):
            if not node:
                return None
            return {
                "key": node.key,
                "data": node.data,
                "left": _node_to_dict(node.left),
                "right": _node_to_dict(node.right)
            }
        return {
            "size": self.size,
            "root": _node_to_dict(self.root)
        }
