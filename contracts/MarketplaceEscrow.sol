// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MarketplaceEscrow {
    enum OrderStatus {
        Available,
        Paid,
        Shipped,
        Completed
    }

    struct Product {
        uint256 id;
        string name;
        string description;
        string ipfsHash;
        uint256 price;
        address seller;
        address buyer;
        OrderStatus status;
    }

    struct Review {
        address reviewer;
        uint8 rating;
        string comment;
        uint256 timestamp;
    }

    Product[] private products;
    mapping(uint256 => Review[]) private reviews;

    function listProduct(
        string calldata name,
        string calldata description,
        string calldata ipfsHash,
        uint256 price
    ) external {
        require(bytes(name).length > 0, "Product name is required");
        require(bytes(description).length > 0, "Description is required");
        require(bytes(ipfsHash).length > 0, "Image CID is required");
        require(price > 0, "Price must be greater than zero");

        products.push(Product({
            id: products.length + 1,
            name: name,
            description: description,
            ipfsHash: ipfsHash,
            price: price,
            seller: msg.sender,
            buyer: address(0),
            status: OrderStatus.Available
        }));
    }

    function buyProduct(uint256 productId) external payable {
        Product storage product = getProduct(productId);

        require(product.status == OrderStatus.Available, "Product is not available");
        require(msg.sender != product.seller, "Seller cannot buy own product");
        require(msg.value == product.price, "Send the exact product price");

        product.buyer = msg.sender;
        product.status = OrderStatus.Paid;
    }

    function markAsShipped(uint256 productId) external {
        Product storage product = getProduct(productId);

        require(msg.sender == product.seller, "Only the seller can mark as shipped");
        require(product.status == OrderStatus.Paid, "Product must be paid first");

        product.status = OrderStatus.Shipped;
    }

    function confirmDelivery(uint256 productId) external {
        Product storage product = getProduct(productId);

        require(msg.sender == product.buyer, "Only the buyer can confirm delivery");
        require(product.status == OrderStatus.Shipped, "Product must be shipped first");

        product.status = OrderStatus.Completed;

        (bool sent, ) = payable(product.seller).call{value: product.price}("");
        require(sent, "Escrow payment failed");
    }

    function submitReview(
        uint256 productId,
        uint8 rating,
        string calldata comment
    ) external {
        Product storage product = getProduct(productId);

        require(msg.sender == product.buyer, "Only the buyer can review");
        require(product.status == OrderStatus.Completed, "Order must be completed first");
        require(rating >= 1 && rating <= 5, "Rating must be from 1 to 5");
        require(bytes(comment).length > 0, "Review comment is required");

        reviews[productId].push(Review({
            reviewer: msg.sender,
            rating: rating,
            comment: comment,
            timestamp: block.timestamp
        }));
    }

    function getAllProducts() external view returns (Product[] memory) {
        return products;
    }

    function getProductReviews(uint256 productId) external view returns (Review[] memory) {
        require(productId > 0 && productId <= products.length, "Product does not exist");
        return reviews[productId];
    }

    function getProduct(uint256 productId) private view returns (Product storage) {
        require(productId > 0 && productId <= products.length, "Product does not exist");
        return products[productId - 1];
    }
}