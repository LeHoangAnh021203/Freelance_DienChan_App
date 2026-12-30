import 'package:dien_chan_app/acupoint_calibration.dart';
import 'package:dien_chan_app/bqc_grid_reference.dart';
import 'package:dien_chan_app/dien_chan_safety.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Set<String> warned(HealthCondition condition) => {
    for (final code in bqcGridReferences.keys)
      if (acupointWarnings(code, {condition}).isNotEmpty) code,
  };

  test('Phác đồ có dữ liệu đầy đủ và mọi huyệt đều có vị trí', () {
    expect(selfCareProtocols.length, 20);
    expect(selfCareProtocols.map((p) => p.id).toSet().length, 20);
    for (final protocol in selfCareProtocols) {
      expect(protocol.points, isNotEmpty, reason: protocol.titleVi);
      expect(protocol.codes.toSet().length, protocol.codes.length);
      expect(protocol.redFlagsVi, isNotEmpty, reason: protocol.titleVi);
      expect(protocol.redFlagsEn.length, protocol.redFlagsVi.length);
      for (final code in protocol.codes) {
        expect(
          bqcGridReferences.containsKey(code),
          isTrue,
          reason: '${protocol.titleVi}: $code',
        );
      }
    }
  });

  test('Không có phác đồ cho tình trạng cấp cứu', () {
    for (final protocol in selfCareProtocols) {
      final title = protocol.titleVi.toLowerCase();
      for (final word in [
        'cấp cứu',
        'ngất',
        'ruột thừa',
        'khối u',
        'khó thở',
        'nghẹt thở',
      ]) {
        expect(title, isNot(contains(word)));
      }
    }
  });

  test('Không khai tình trạng nào thì không có cảnh báo', () {
    for (final code in bqcGridReferences.keys) {
      expect(acupointWarnings(code, const {}), isEmpty);
    }
  });

  test('Cảnh báo huyết áp', () {
    expect(warned(HealthCondition.highBp), {
      '1',
      '19',
      '50',
      '62',
      '126',
      '365',
    });
    expect(warned(HealthCondition.lowBp), {'3', '8', '26', '51', '461'});
    final medication = warned(HealthCondition.bpMedication);
    expect(medication, containsAll(['0', '1', '16', '26', '50', '51', '61']));
    expect(medication, isNot(contains('124')));
  });

  test('Mang thai: huyệt 19, 63 và 235 bị cấm, quanh miệng được nhắc', () {
    for (final code in ['19', '63', '235']) {
      final warnings = acupointWarnings(code, {HealthCondition.pregnant});
      expect(warnings.single.forbidden, isTrue, reason: code);
    }
    for (final code in ['0', '87', '127', '156', '222']) {
      final warnings = acupointWarnings(code, {HealthCondition.pregnant});
      expect(warnings.single.forbidden, isFalse, reason: code);
    }
    expect(acupointWarnings('124', {HealthCondition.pregnant}), isEmpty);
  });

  test('Trĩ, loét dạ dày và lưu ý ấn nhẹ', () {
    expect(warned(HealthCondition.hemorrhoids), {'51'});
    expect(warned(HealthCondition.stomachUlcer), {'17'});
    expect(acupointGentleNote('61'), isNotNull);
    expect(acupointCautions('61'), isNotEmpty);
  });

  test('Huyệt chỉ có một bên ghi đúng bên của người bệnh', () {
    PointSide side(int protocolId, String code) => selfCareProtocols
        .firstWhere((p) => p.id == protocolId)
        .points
        .firstWhere((p) => p.code == code)
        .side;
    expect(side(57, '50'), PointSide.right);
    expect(side(57, '41'), PointSide.right);
    expect(side(6, '37'), PointSide.left);
    expect(side(3, '39'), PointSide.left);
    expect(side(33, '300'), PointSide.right);
    expect(side(33, '0'), PointSide.left);
    expect(acupointLocationLabel('70'), contains('trái'));
    expect(acupointLocationLabel('49'), contains('phải'));
  });
}
