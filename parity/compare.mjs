/** The differences between two page descriptions, as readable lines. */
export function findDifferences(expected, actual, path = expected.tag) {
  const differences = [];
  const report = (what, from, to) => {
    if (from !== to) {
      differences.push(`${path}\n    ${what}: ${JSON.stringify(from)} -> ${JSON.stringify(to)}`);
    }
  };

  if (expected.tag !== actual.tag) {
    report('element', expected.tag, actual.tag);
    return differences;
  }

  report('text', expected.text, actual.text);
  report('position and size', expected.box, actual.box);
  for (const kind of ['attributes', 'styles']) {
    for (const name of new Set([...Object.keys(expected[kind]), ...Object.keys(actual[kind])])) {
      report(kind === 'styles' ? name : `attribute ${name}`, expected[kind][name], actual[kind][name]);
    }
  }

  const label = ({ tag, attributes }) => (attributes.class ? `${tag}.${attributes.class.split(' ')[0]}` : tag);
  if (expected.children.length !== actual.children.length) {
    report('children', expected.children.map(label).join(', '), actual.children.map(label).join(', '));
  }
  expected.children.slice(0, actual.children.length).forEach((child, index) => {
    differences.push(...findDifferences(child, actual.children[index], `${path} > ${label(child)}`));
  });

  return differences;
}
