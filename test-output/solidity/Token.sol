// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Token {
  event Transferred(address from, address to, uint256 amount);

  address public immutable owner;
  uint256 public count;

  constructor() {
    owner = msg.sender;
    count = 0;
  }

  function increment(uint256 amount) public returns (uint256 newCount) {
    require(msg.sender != 0x0, "Invalid sender");
    count = count + amount;
    emit Transferred(msg.sender, owner, amount);
    return count;
  }

}