/// Lớp dữ liệu an toàn: phác đồ, vị trí huyệt và cảnh báo theo tình trạng sức khỏe.
///
/// TRẠNG THÁI: BẢN NHÁP. Bộ huyệt và vị trí cần thầy Bùi Minh Tâm duyệt; dấu
/// hiệu cần đi khám cần bác sĩ duyệt trước khi phát hành.
/// Không phụ thuộc Flutter để kiểm thử độc lập.
library;

enum HealthCondition {
  bpMedication('Đang uống thuốc huyết áp', 'Taking blood pressure medicine'),
  highBp('Huyết áp cao', 'High blood pressure'),
  lowBp('Huyết áp thấp', 'Low blood pressure'),
  pregnant('Đang mang thai', 'Pregnant'),
  hemorrhoids('Bệnh trĩ', 'Hemorrhoids'),
  epilepsy('Động kinh', 'Epilepsy'),
  stomachUlcer('Loét dạ dày', 'Stomach ulcer');

  const HealthCondition(this.vi, this.en);
  final String vi;
  final String en;
}

class PointWarning {
  const PointWarning(this.vi, this.en, {this.forbidden = false});
  final String vi;
  final String en;

  /// Cấm tuyệt đối: chỉ cho bỏ qua, không cho làm tiếp.
  final bool forbidden;
}

enum PointSide { both, right, left }

class ProtocolPoint {
  const ProtocolPoint(this.code, [this.side = PointSide.both]);
  final String code;

  /// Bên của NGƯỜI BỆNH, không phải bên của hình.
  final PointSide side;
}

class SelfCareProtocol {
  const SelfCareProtocol({
    required this.id,
    required this.titleVi,
    required this.titleEn,
    required this.categoryId,
    required this.topDown,
    required this.points,
    required this.howToVi,
    required this.howToEn,
    required this.redFlagsVi,
    required this.redFlagsEn,
    this.urgent = false,
  });

  final int id;
  final String titleVi;
  final String titleEn;
  final String categoryId;

  /// true: từ trán xuống cằm. false: từ cằm lên trán. [points] đã xếp sẵn.
  final bool topDown;
  final List<ProtocolPoint> points;
  final String howToVi;
  final String howToEn;
  final List<String> redFlagsVi;
  final List<String> redFlagsEn;

  /// Dấu hiệu cảnh báo có thể là cấp cứu: hiện lời nhắc gọi 115.
  final bool urgent;

  List<String> get codes => [for (final point in points) point.code];
  int get minutes => (points.length * secondsPerPoint / 60).ceil();
}

const secondsPerPoint = 30;

const _raisesBp = {'1', '19', '23', '37', '50', '53', '62', '63', '103', '126', '300', '365', '0', '6'};
const _lowersBp = {'3', '8', '12', '14', '15', '16', '26', '29', '39', '40', '41', '51', '54', '55', '57', '61', '85', '87', '100', '143', '173', '180', '188', '222', '277', '461'};
const _regulatesBp = {'17', '156'};
const _aroundMouth = {'6', '7', '11', '17', '19', '22', '29', '35', '38', '44', '51', '53', '63', '80', '85', '87', '89', '101', '104', '105', '113', '127', '156', '157', '159', '163', '222', '226', '227', '228', '229', '235', '236', '247', '254', '255', '256', '257', '286', '287', '292', '293', '305', '346', '347', '365', '511', '521'};

/// Cảnh báo của một huyệt với đúng những tình trạng người dùng đã khai.
List<PointWarning> acupointWarnings(
  String code,
  Set<HealthCondition> conditions,
) {
  final result = <PointWarning>[];
  if (conditions.contains(HealthCondition.pregnant)) {
    if (code == '19' || code == '63' || code == '235') {
      result.add(
        PointWarning(
          'Không được tác động huyệt $code khi đang mang thai.',
          'Never stimulate point $code during pregnancy.',
          forbidden: true,
        ),
      );
    } else if (code == '0' || code == '87') {
      result.add(
        PointWarning(
          'Huyệt $code có thể làm co tử cung. Đang mang thai thì nên tránh.',
          'Point $code may cause the womb to contract. Avoid it during pregnancy.',
        ),
      );
    } else if (_aroundMouth.contains(code)) {
      result.add(
        const PointWarning(
          'Phụ nữ có thai nên tránh các huyệt quanh miệng.',
          'Avoid points around the mouth during pregnancy.',
        ),
      );
    }
  }
  if (conditions.contains(HealthCondition.highBp)) {
    if (const {'1', '19', '50', '126'}.contains(code)) {
      result.add(
        PointWarning(
          'Không dùng huyệt $code cho người huyết áp cao.',
          'Do not use point $code with high blood pressure.',
        ),
      );
    } else if (const {'62', '365'}.contains(code)) {
      result.add(
        PointWarning(
          'Huyệt $code có thể làm tăng huyết áp. Bạn nên tránh.',
          'Point $code may raise blood pressure. Please avoid it.',
        ),
      );
    }
  }
  if (conditions.contains(HealthCondition.lowBp) &&
      const {'3', '8', '26', '51', '461'}.contains(code)) {
    result.add(
      PointWarning(
        'Không dùng huyệt $code cho người huyết áp thấp.',
        'Do not use point $code with low blood pressure.',
      ),
    );
  }
  if (conditions.contains(HealthCondition.bpMedication) &&
      (_raisesBp.contains(code) ||
          _lowersBp.contains(code) ||
          _regulatesBp.contains(code))) {
    result.add(
      PointWarning(
        'Huyệt $code có tác động lên huyết áp. Người đang uống thuốc huyết áp nên tránh.',
        'Point $code affects blood pressure. Avoid it while taking blood pressure medicine.',
      ),
    );
  }
  if (conditions.contains(HealthCondition.hemorrhoids) && code == '51') {
    result.add(
      const PointWarning(
        'Không dùng huyệt 51 cho người bị trĩ.',
        'Do not use point 51 with hemorrhoids.',
      ),
    );
  }
  if (conditions.contains(HealthCondition.stomachUlcer) && code == '17') {
    result.add(
      const PointWarning(
        'Tránh huyệt 17 khi bị loét, nhất là bên trái.',
        'Avoid point 17 with an ulcer, especially on the left side.',
      ),
    );
  }
  return result;
}

/// Toàn bộ lưu ý của một huyệt, để hiện cho người chưa khai tình trạng.
List<PointWarning> acupointCautions(String code) => [
  ...acupointWarnings(code, HealthCondition.values.toSet()),
  ?acupointGentleNote(code),
];

PointWarning? acupointGentleNote(String code) => switch (code) {
  '61' => const PointWarning(
    'Chỉ ấn nhẹ, không ấn sâu và mạnh, nhất là bên trái.',
    'Press lightly. Never press deep or hard, especially on the left.',
  ),
  '26' => const PointWarning(
    'Không lạm dụng riêng huyệt này.',
    'Do not overuse this point on its own.',
  ),
  '60' || '100' => const PointWarning(
    'Sát mạch máu, chỉ ấn nhẹ.',
    'Close to a blood vessel. Press lightly.',
  ),
  '73' || '130' || '131' || '179' || '188' || '196' || '283' =>
    const PointWarning(
      'Gần mắt, chỉ day nhẹ, không ấn lên nhãn cầu.',
      'Near the eye. Massage gently and never press on the eyeball.',
    ),
  _ => null,
};

/// Mô tả vị trí theo mốc trên mặt người bệnh (trái/phải là của người bệnh).
const acupointLocations = <String, String>{
  '0': 'Bờ giữa bình tai và da mặt, ngang khuyết dưới bình tai',
  '1': 'Giữa sống mũi, phía trên chóp mũi',
  '3': 'Thẳng dưới con ngươi, ngang đầu trên cánh mũi',
  '5': 'Sát cánh mũi, ngang giữa cánh mũi',
  '8': 'Chỗ lõm nhất của sống mũi, giữa hai mắt',
  '9': 'Phía ngoài má, ngang khóe miệng',
  '12': 'Cạnh sống mũi, ngang huyệt 8',
  '14': 'Dưới dái tai, chỗ giáp góc hàm',
  '15': 'Hõm sâu sau dái tai',
  '16': 'Trước tai, chỗ chân vành tai trên giáp mặt',
  '17': 'Thẳng trên khóe miệng, ngang giữa nhân trung',
  '19': 'Đỉnh nhân trung, chỗ giáp mũi',
  '20': 'Cạnh sống mũi, sát huyệt 8',
  '21': 'Cạnh sống mũi, trên huyệt 290 khoảng 3–4 mm',
  '22': 'Giữa cằm, dưới huyệt 127',
  '26': 'Giữa hai đầu chân mày',
  '29': 'Ngoài khóe miệng 4 mm',
  '34': 'Trên đầu chân mày khoảng 5 mm',
  '37': 'Thẳng dưới con ngươi trái, ngang giữa cánh mũi',
  '38': 'Trên nếp mũi má, ngang giữa nhân trung',
  '39': 'Trên nếp mũi má bên trái, ngang chân cánh mũi',
  '40': 'Bên trái, ngang huyệt 37, hơi ra ngoài',
  '41': 'Bên phải, thẳng dưới bờ ngoài tròng đen, ngang chân cánh mũi',
  '43': 'Trên mũi, ngay dưới huyệt 1',
  '45': 'Cạnh mũi, ngang huyệt 43',
  '50': 'Thẳng dưới con ngươi phải, ngang chân cánh mũi',
  '51': 'Hai bên cằm, thẳng dưới đầu mắt, ngang chỗ cằm nhô nhất',
  '57': 'Chỗ lõm trên bình tai, phía trước tai',
  '58': 'Bên trái, cạnh huyệt 61',
  '59': 'Đỉnh gò má',
  '60': 'Trên gò má, phía ngoài huyệt 59',
  '61': 'Đầu trên cánh mũi, cuối nếp mũi má',
  '62': 'Phía hàm, ngang huyệt 127',
  '63': 'Giữa nhân trung',
  '64': 'Chỗ thấp nhất ở chân cánh mũi',
  '65': 'Điểm cao nhất của đầu chân mày',
  '73': 'Bờ dưới hốc mắt, thẳng con ngươi',
  '74': 'Giữa viền cánh mũi',
  '85': 'Thẳng dưới khóe miệng, ngang viền môi dưới',
  '87': 'Chỗ nhô nhất của cằm',
  '96': 'Dọc bờ trước tóc mai, ngang khóe miệng',
  '98': 'Trên điểm cao nhất của chân mày',
  '100': 'Chỗ lõm dưới đuôi chân mày khoảng 1 cm',
  '103': 'Chính giữa trán',
  '106': 'Giữa trán, nằm giữa huyệt 103 và 26',
  '107': 'Cạnh huyệt 106',
  '113': 'Thẳng dưới huyệt 64, ngang giữa nhân trung',
  '124': 'Hai bên giữa trán, thẳng trên bờ ngoài tròng đen',
  '126': 'Giữa trán, sát chân tóc',
  '127': 'Chỗ lõm giữa môi dưới và cằm',
  '132': 'Trên má, thẳng dưới đuôi mắt, ngang giữa cánh mũi',
  '143': 'Dưới mũi, giữa hai lỗ mũi',
  '156': 'Bờ cong trên ụ cằm, thẳng dưới đầu mắt',
  '173': 'Đầu mũi',
  '177': 'Thái dương, sát chân tóc',
  '179': 'Điểm thấp nhất của đầu chân mày',
  '180': 'Vùng thái dương, ngang huyệt 26',
  '184': 'Cạnh mũi, sát bờ dưới xương mũi',
  '189': 'Chỗ xương sống mũi nhô nhất',
  '191': 'Sát chân tóc thái dương, ngang huyệt 103',
  '196': 'Giữa đầu chân mày và sống mũi',
  '197': 'Trên trán, thẳng đầu chân mày',
  '210': 'Dưới chân tóc khoảng 5 mm, thẳng đầu mắt',
  '217': 'Cuối chân mày',
  '222': 'Nếp mũi má, ngang khóe miệng',
  '233': 'Bên phải, phía trên giữa huyệt 41 và 50',
  '235': 'Giữa cằm, ngay dưới huyệt 127',
  '240': 'Giữa huyệt 26 và 65',
  '256': 'Gờ xương hàm dưới, phía cằm',
  '267': 'Giữa chân mày, thẳng con ngươi',
  '269': 'Trên má, ngang huyệt 3',
  '275': 'Trước dái tai, ngang dái tai',
  '276': 'Trên má, thẳng đuôi mắt, ngang huyệt 3',
  '287': 'Dưới lỗ mũi, ngang huyệt 19',
  '290': 'Cạnh mũi, ngang huyệt 1',
  '292': 'Gờ xương hàm, thẳng con ngươi',
  '293': 'Gờ xương hàm, phía ngoài huyệt 292',
  '300': 'Trên trán, ở một phần tư trên',
  '312': 'Ngay dưới huyệt 26',
  '344': 'Gờ xương hàm, gần huyệt 343',
  '345': 'Gờ xương hàm, gần huyệt 344',
  '346': 'Gờ xương hàm, trước huyệt 345',
  '365': 'Dưới huyệt 87, chỗ chẻ đôi của cằm',
  '405': 'Trên trán, thẳng đầu chân mày',
  '421': 'Trên trán, thẳng đầu mắt',
  '461': 'Thẳng dưới đuôi mắt, ngang viền môi dưới',
  '467': 'Cạnh mũi, trên cánh mũi',
  '491': 'Cạnh mũi, sát trên huyệt 61',
};

const selfCareProtocols = <SelfCareProtocol>[
  SelfCareProtocol(
    id: 47,
    titleVi: 'Mất ngủ',
    titleEn: 'Insomnia',
    categoryId: 'than-kinh',
    topDown: true,
    points: [
      ProtocolPoint('124'),
      ProtocolPoint('34'),
      ProtocolPoint('267'),
      ProtocolPoint('217'),
      ProtocolPoint('16'),
      ProtocolPoint('51'),
    ],
    howToVi: 'Dùng đầu tròn cây dò, day nhẹ từng huyệt.',
    howToEn: 'Use the rounded tip of the probe and massage each point gently.',
    redFlagsVi: [
      'Mất ngủ kéo dài nhiều tuần',
      'Buồn bã, lo âu nhiều',
      'Ngưng thở, nghẹt thở khi ngủ',
    ],
    redFlagsEn: [
      'Sleeplessness lasting several weeks',
      'Low mood or strong anxiety',
      'Pauses in breathing or choking during sleep',
    ],
  ),
  SelfCareProtocol(
    id: 36,
    titleVi: 'Đau lưng',
    titleEn: 'Back pain',
    categoryId: 'co-xuong-khop',
    topDown: true,
    points: [
      ProtocolPoint('126'),
      ProtocolPoint('558'),
      ProtocolPoint('300'),
      ProtocolPoint('342'),
      ProtocolPoint('1'),
      ProtocolPoint('45'),
      ProtocolPoint('170'),
      ProtocolPoint('0'),
      ProtocolPoint('87'),
    ],
    howToVi: 'Dùng cây dò, ấn từng huyệt.',
    howToEn: 'Use the probe and press each point.',
    redFlagsVi: [
      'Đau sau khi té ngã hoặc tai nạn',
      'Yếu, tê chân, khó đi tiểu hoặc không giữ được tiểu',
      'Kèm sốt hoặc sụt cân',
    ],
    redFlagsEn: [
      'Pain after a fall or accident',
      'Leg weakness or numbness, trouble urinating or loss of bladder control',
      'Fever or weight loss',
    ],
  ),
  SelfCareProtocol(
    id: 10,
    titleVi: 'Đau đầu, chỏm gáy',
    titleEn: 'Headache and back-of-head pain',
    categoryId: 'than-kinh',
    topDown: true,
    urgent: true,
    points: [
      ProtocolPoint('560'),
      ProtocolPoint('8'),
      ProtocolPoint('1'),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('50', PointSide.right),
      ProtocolPoint('41', PointSide.right),
      ProtocolPoint('53'),
      ProtocolPoint('127'),
      ProtocolPoint('22'),
      ProtocolPoint('87'),
    ],
    howToVi: 'Dùng cây dò. Có thể lăn thêm ở cổ gáy đang cứng.',
    howToEn: 'Use the probe. You may also roll the stiff area of the neck.',
    redFlagsVi: [
      'Đau dữ dội, đột ngột',
      'Yếu liệt, méo miệng, nói khó',
      'Sốt cao, cứng cổ, nôn nhiều',
    ],
    redFlagsEn: [
      'Sudden, severe pain',
      'Weakness, drooping face or trouble speaking',
      'High fever, stiff neck or repeated vomiting',
    ],
  ),
  SelfCareProtocol(
    id: 57,
    titleVi: 'Đau nửa đầu',
    titleEn: 'One-sided headache',
    categoryId: 'than-kinh',
    topDown: true,
    urgent: true,
    points: [
      ProtocolPoint('124'),
      ProtocolPoint('180'),
      ProtocolPoint('61'),
      ProtocolPoint('50', PointSide.right),
      ProtocolPoint('41', PointSide.right),
      ProtocolPoint('51'),
    ],
    howToVi: 'Tìm thêm điểm đau ở thái dương và các ngón tay, kích thích khoảng 30 giây.',
    howToEn: 'Look for sore spots on the temples and fingers and stimulate them for about 30 seconds.',
    redFlagsVi: [
      'Đau dữ dội, đột ngột, khác mọi lần',
      'Yếu liệt, méo miệng, nói khó',
      'Nhìn mờ hoặc mất thị lực',
    ],
    redFlagsEn: [
      'Sudden, severe pain unlike earlier headaches',
      'Weakness, drooping face or trouble speaking',
      'Blurred or lost vision',
    ],
  ),
  SelfCareProtocol(
    id: 58,
    titleVi: 'Đau răng',
    titleEn: 'Toothache',
    categoryId: 'tmh',
    topDown: true,
    points: [
      ProtocolPoint('26'),
      ProtocolPoint('180'),
      ProtocolPoint('188'),
      ProtocolPoint('196'),
      ProtocolPoint('16'),
      ProtocolPoint('57'),
      ProtocolPoint('45'),
      ProtocolPoint('3'),
      ProtocolPoint('61'),
      ProtocolPoint('0'),
      ProtocolPoint('14'),
      ProtocolPoint('51'),
    ],
    howToVi: 'Khi đang nhức nhiều, tác động huyệt 51 khoảng 30 giây.',
    howToEn: 'When the pain is strong, stimulate point 51 for about 30 seconds.',
    redFlagsVi: [
      'Sưng mặt, sốt',
      'Khó nuốt, khó há miệng',
      'Đau kéo dài hơn hai ngày',
    ],
    redFlagsEn: [
      'Swollen face or fever',
      'Trouble swallowing or opening the mouth',
      'Pain lasting more than two days',
    ],
  ),
  SelfCareProtocol(
    id: 65,
    titleVi: 'Viêm xoang',
    titleEn: 'Sinusitis',
    categoryId: 'tmh',
    topDown: true,
    points: [
      ProtocolPoint('209'),
      ProtocolPoint('491'),
      ProtocolPoint('467'),
      ProtocolPoint('61'),
      ProtocolPoint('38'),
      ProtocolPoint('17'),
    ],
    howToVi: 'Dùng cây dò. Có thể lăn thêm dọc hai bên cột sống.',
    howToEn: 'Use the probe. You may also roll along both sides of the spine.',
    redFlagsVi: [
      'Sưng đỏ quanh mắt, nhìn mờ',
      'Sốt cao, đau đầu dữ dội',
      'Kéo dài hơn 10 ngày',
    ],
    redFlagsEn: [
      'Redness or swelling around the eyes, blurred vision',
      'High fever or severe headache',
      'Symptoms lasting more than 10 days',
    ],
  ),
  SelfCareProtocol(
    id: 23,
    titleVi: 'Viêm mũi',
    titleEn: 'Runny or blocked nose',
    categoryId: 'tmh',
    topDown: true,
    urgent: true,
    points: [
      ProtocolPoint('197'),
      ProtocolPoint('189'),
      ProtocolPoint('491'),
      ProtocolPoint('61'),
      ProtocolPoint('0'),
      ProtocolPoint('287'),
      ProtocolPoint('7'),
    ],
    howToVi: 'Dùng cây dò, ấn nhẹ quanh mũi.',
    howToEn: 'Use the probe and press gently around the nose.',
    redFlagsVi: [
      'Khó thở, khò khè',
      'Chảy máu mũi nhiều',
      'Sốt cao',
    ],
    redFlagsEn: [
      'Trouble breathing or wheezing',
      'Heavy nosebleed',
      'High fever',
    ],
  ),
  SelfCareProtocol(
    id: 39,
    titleVi: 'Táo bón',
    titleEn: 'Constipation',
    categoryId: 'tieu-hoa',
    topDown: true,
    points: [
      ProtocolPoint('143'),
      ProtocolPoint('41', PointSide.right),
      ProtocolPoint('19'),
      ProtocolPoint('38'),
    ],
    howToVi: 'Dùng bàn tay xoa quanh miệng từ phải qua trái rồi xuống dưới, đến khi thấy ấm.',
    howToEn: 'With your palm, rub around the mouth from right to left and then down until it feels warm.',
    redFlagsVi: [
      'Đau bụng dữ dội, nôn',
      'Đi cầu ra máu',
      'Sụt cân, táo bón mới xuất hiện kéo dài',
    ],
    redFlagsEn: [
      'Severe abdominal pain or vomiting',
      'Blood in the stool',
      'Weight loss or a new, lasting change in bowel habits',
    ],
  ),
  SelfCareProtocol(
    id: 43,
    titleVi: 'Cảm lạnh',
    titleEn: 'Common cold',
    categoryId: 'ho-hap',
    topDown: false,
    urgent: true,
    points: [
      ProtocolPoint('156'),
      ProtocolPoint('127'),
      ProtocolPoint('7'),
      ProtocolPoint('17'),
      ProtocolPoint('0'),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('170'),
      ProtocolPoint('1'),
      ProtocolPoint('73'),
      ProtocolPoint('360'),
      ProtocolPoint('300'),
    ],
    howToVi: 'Dùng cây dò. Có thể lăn thêm ở lưng bằng cầu gai đôi lớn.',
    howToEn: 'Use the probe. You may also roll the back with a large double spiky roller.',
    redFlagsVi: [
      'Khó thở hoặc đau ngực',
      'Sốt cao trên 39°C hoặc quá 3 ngày',
      'Trẻ nhỏ, người già yếu, đang có thai',
    ],
    redFlagsEn: [
      'Trouble breathing or chest pain',
      'Fever above 39°C or lasting more than 3 days',
      'A young child, a frail older person or pregnancy',
    ],
  ),
  SelfCareProtocol(
    id: 6,
    titleVi: 'Đau khớp',
    titleEn: 'Joint pain',
    categoryId: 'co-xuong-khop',
    topDown: true,
    points: [
      ProtocolPoint('300'),
      ProtocolPoint('26'),
      ProtocolPoint('3'),
      ProtocolPoint('61'),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('50', PointSide.right),
      ProtocolPoint('38'),
      ProtocolPoint('17'),
    ],
    howToVi: 'Đau một điểm: lăn đinh tại chỗ. Đau lan: lăn cầu gai đôi nhỏ.',
    howToEn: 'For one sore spot, use the pin roller on it. For spreading pain, use a small double spiky roller.',
    redFlagsVi: [
      'Khớp sưng nóng đỏ kèm sốt',
      'Đau sau chấn thương, không cử động được',
    ],
    redFlagsEn: [
      'A hot, red, swollen joint with fever',
      'Pain after an injury, unable to move the joint',
    ],
  ),
  SelfCareProtocol(
    id: 56,
    titleVi: 'Đau cơ, viêm khớp',
    titleEn: 'Muscle and joint ache',
    categoryId: 'co-xuong-khop',
    topDown: true,
    points: [
      ProtocolPoint('16'),
      ProtocolPoint('61'),
      ProtocolPoint('50', PointSide.right),
      ProtocolPoint('19'),
      ProtocolPoint('38'),
      ProtocolPoint('156'),
    ],
    howToVi: 'Lăn trực tiếp chỗ đau bằng cây lăn đinh đôi nhỏ.',
    howToEn: 'Roll the sore area directly with a small double pin roller.',
    redFlagsVi: [
      'Khớp sưng nóng đỏ kèm sốt',
      'Sưng đau một bên chân',
    ],
    redFlagsEn: [
      'A hot, red, swollen joint with fever',
      'Pain and swelling in one leg',
    ],
  ),
  SelfCareProtocol(
    id: 13,
    titleVi: 'Đau thần kinh tọa',
    titleEn: 'Sciatica',
    categoryId: 'co-xuong-khop',
    topDown: true,
    points: [
      ProtocolPoint('210'),
      ProtocolPoint('197'),
      ProtocolPoint('34'),
      ProtocolPoint('5'),
      ProtocolPoint('74'),
      ProtocolPoint('17'),
      ProtocolPoint('461'),
    ],
    howToVi: 'Dùng cây dò, ấn từng huyệt.',
    howToEn: 'Use the probe and press each point.',
    redFlagsVi: [
      'Yếu chân, tê vùng yên ngựa',
      'Khó tiểu hoặc không giữ được tiểu',
    ],
    redFlagsEn: [
      'Leg weakness or numbness in the groin area',
      'Trouble urinating or loss of bladder control',
    ],
  ),
  SelfCareProtocol(
    id: 46,
    titleVi: 'Đau bụng kinh',
    titleEn: 'Period pain',
    categoryId: 'tiet-nieu',
    topDown: true,
    points: [
      ProtocolPoint('300'),
      ProtocolPoint('103'),
      ProtocolPoint('1'),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('127'),
      ProtocolPoint('156'),
    ],
    howToVi: 'Dùng cây dò, day nhẹ.',
    howToEn: 'Use the probe and massage gently.',
    redFlagsVi: [
      'Đang có thai hoặc trễ kinh',
      'Đau dữ dội, sốt',
      'Ra máu nhiều bất thường',
    ],
    redFlagsEn: [
      'Pregnancy or a late period',
      'Severe pain or fever',
      'Unusually heavy bleeding',
    ],
  ),
  SelfCareProtocol(
    id: 41,
    titleVi: 'Viêm họng',
    titleEn: 'Sore throat',
    categoryId: 'ho-hap',
    topDown: true,
    urgent: true,
    points: [
      ProtocolPoint('8'),
      ProtocolPoint('61'),
      ProtocolPoint('38'),
      ProtocolPoint('275'),
      ProtocolPoint('14'),
    ],
    howToVi: 'Gõ nhẹ huyệt 275 bằng búa nhỏ. Xoa ấm hai bên tai rồi hai cổ tay.',
    howToEn: 'Tap point 275 lightly with a small hammer. Rub both ears and then both wrists until warm.',
    redFlagsVi: [
      'Khó thở, khó nuốt nước bọt',
      'Sốt cao',
      'Đau quá một tuần',
    ],
    redFlagsEn: [
      'Trouble breathing or swallowing saliva',
      'High fever',
      'Pain lasting more than a week',
    ],
  ),
  SelfCareProtocol(
    id: 50,
    titleVi: 'Ngủ ngáy',
    titleEn: 'Snoring',
    categoryId: 'ho-hap',
    topDown: true,
    points: [
      ProtocolPoint('265'),
      ProtocolPoint('277'),
      ProtocolPoint('288'),
      ProtocolPoint('275'),
      ProtocolPoint('297'),
    ],
    howToVi: 'Dùng cây dò, ấn từng huyệt trước tai.',
    howToEn: 'Use the probe and press each point in front of the ear.',
    redFlagsVi: [
      'Ngưng thở khi ngủ',
      'Buồn ngủ nhiều ban ngày',
    ],
    redFlagsEn: [
      'Pauses in breathing during sleep',
      'Marked daytime sleepiness',
    ],
  ),
  SelfCareProtocol(
    id: 3,
    titleVi: 'Mất tập trung',
    titleEn: 'Poor concentration',
    categoryId: 'than-kinh',
    topDown: false,
    urgent: true,
    points: [
      ProtocolPoint('127'),
      ProtocolPoint('0'),
      ProtocolPoint('39', PointSide.left),
      ProtocolPoint('41', PointSide.right),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('1'),
      ProtocolPoint('103'),
      ProtocolPoint('300'),
      ProtocolPoint('126'),
    ],
    howToVi: 'Gõ nhẹ huyệt 103 khoảng 20 lần bằng búa nhỏ.',
    howToEn: 'Tap point 103 lightly about 20 times with a small hammer.',
    redFlagsVi: [
      'Lú lẫn đột ngột',
      'Kèm yếu liệt, nói khó',
    ],
    redFlagsEn: [
      'Sudden confusion',
      'Weakness or trouble speaking',
    ],
  ),
  SelfCareProtocol(
    id: 33,
    titleVi: 'Lo quá mức',
    titleEn: 'Excessive worry',
    categoryId: 'than-kinh',
    topDown: true,
    urgent: true,
    points: [
      ProtocolPoint('300', PointSide.right),
      ProtocolPoint('103'),
      ProtocolPoint('124'),
      ProtocolPoint('34'),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('0', PointSide.left),
    ],
    howToVi: 'Dùng cây dò, day nhẹ, thở chậm.',
    howToEn: 'Use the probe, massage gently and breathe slowly.',
    redFlagsVi: [
      'Lo âu kéo dài, ảnh hưởng sinh hoạt',
      'Hoảng sợ, đau ngực, khó thở',
      'Có ý nghĩ làm hại bản thân',
    ],
    redFlagsEn: [
      'Lasting anxiety that affects daily life',
      'Panic, chest pain or trouble breathing',
      'Thoughts of harming yourself',
    ],
  ),
  SelfCareProtocol(
    id: 69,
    titleVi: 'Nhiều mồ hôi',
    titleEn: 'Heavy sweating',
    categoryId: 'tong-quat',
    topDown: true,
    urgent: true,
    points: [
      ProtocolPoint('179'),
      ProtocolPoint('188'),
      ProtocolPoint('283'),
      ProtocolPoint('8'),
      ProtocolPoint('59'),
      ProtocolPoint('60'),
      ProtocolPoint('3'),
    ],
    howToVi: 'Các huyệt gần mắt: chỉ day nhẹ, không ấn lên nhãn cầu.',
    howToEn: 'For points near the eyes, massage gently and never press on the eyeball.',
    redFlagsVi: [
      'Vã mồ hôi kèm đau ngực, khó thở',
      'Đổ mồ hôi đêm kèm sụt cân, sốt',
    ],
    redFlagsEn: [
      'Sweating with chest pain or trouble breathing',
      'Night sweats with weight loss or fever',
    ],
  ),
  SelfCareProtocol(
    id: 29,
    titleVi: 'Tiểu đêm',
    titleEn: 'Night-time urination',
    categoryId: 'tiet-nieu',
    topDown: true,
    points: [
      ProtocolPoint('103'),
      ProtocolPoint('16'),
      ProtocolPoint('37', PointSide.left),
      ProtocolPoint('0'),
      ProtocolPoint('19'),
      ProtocolPoint('87'),
    ],
    howToVi: 'Dùng cây dò, ấn từng huyệt.',
    howToEn: 'Use the probe and press each point.',
    redFlagsVi: [
      'Tiểu buốt, tiểu ra máu',
      'Khát nhiều, sụt cân',
      'Không tiểu được',
    ],
    redFlagsEn: [
      'Painful urination or blood in the urine',
      'Strong thirst or weight loss',
      'Unable to urinate',
    ],
  ),
  SelfCareProtocol(
    id: 63,
    titleVi: 'Đau gót chân',
    titleEn: 'Heel pain',
    categoryId: 'co-xuong-khop',
    topDown: true,
    points: [
      ProtocolPoint('461'),
      ProtocolPoint('127'),
      ProtocolPoint('286'),
    ],
    howToVi: 'Dò thêm điểm đau quanh vùng cằm rồi day nhẹ.',
    howToEn: 'Feel for other sore spots around the chin and massage them gently.',
    redFlagsVi: [
      'Sưng nóng đỏ, sốt',
      'Đau sau chấn thương, không đi được',
    ],
    redFlagsEn: [
      'Hot, red swelling or fever',
      'Pain after an injury, unable to walk',
    ],
  ),
];
