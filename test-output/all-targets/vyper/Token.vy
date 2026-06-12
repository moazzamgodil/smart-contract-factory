event Transferred:
  from: address
  to: address
  amount: uint256

owner: address
count: uint256

@deploy
def __init__():
  owner = msg.sender;
  count = 0;

@external
def increment(amount: uint256) -> uint256:
  assert msg.sender != 0x0, "Invalid sender";
  count = count + amount;
  emit Transferred(msg.sender, owner, amount);
  return count;