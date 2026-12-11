import 'package:dart_kit/widgets/chip_row.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('a row of chips', () => expect(const ChipRow(labels: ['Photos']).labels, ['Photos']));
}
