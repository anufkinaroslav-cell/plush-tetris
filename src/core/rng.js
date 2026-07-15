function shuffledBag() {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function createBagGenerator() {
  let queue = [];
  return {
    next() {
      if (queue.length === 0) queue = shuffledBag();
      return queue.shift();
    },
  };
}
