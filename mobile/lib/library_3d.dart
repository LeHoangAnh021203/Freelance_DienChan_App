part of 'main.dart';

const _conditionKeys = {
  HealthCondition.bpMedication: 'thuoc',
  HealthCondition.highBp: 'cao',
  HealthCondition.lowBp: 'thap',
  HealthCondition.pregnant: 'thai',
  HealthCondition.hemorrhoids: 'tri',
  HealthCondition.stomachUlcer: 'loet',
  HealthCondition.epilepsy: 'dk',
};

void _openLibrary(BuildContext context, String section, {String? code}) {
  Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (context) {
        return Scaffold(
          appBar: AppBar(
            title: Text(tr('Thư viện 3D', '3D library')),
            actions: [
              IconButton(
                tooltip: tr('Tình trạng sức khỏe', 'Health conditions'),
                icon: const Icon(Icons.monitor_heart_outlined),
                onPressed: () => _openHealthProfile(context),
              ),
            ],
          ),
          body: SafeArea(
            child: Column(
              children: [
                Material(
                  color: const Color(0xFFFFF3D8),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    child: Text(
                      tr(
                        'Bản thử · Nội dung đang chờ duyệt chuyên môn.',
                        'Preview · Content pending professional review.',
                      ),
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color(0xFF65420A),
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: ValueListenableBuilder<Set<HealthCondition>?>(
                    valueListenable: healthProfile,
                    builder: (context, profile, _) {
                      if (!lookupAvailable) {
                        return Center(
                          child: Text(
                            tr(
                              'Thiết bị chưa hỗ trợ thư viện 3D.',
                              '3D library unavailable on this device.',
                            ),
                          ),
                        );
                      }
                      final config = jsonEncode({
                        'section': section,
                        'code': code,
                        'health': profile
                            ?.map((c) => _conditionKeys[c]!)
                            .toList(),
                      });
                      return KeyedSubtree(
                        key: ValueKey(config),
                        child: libraryViewer(config),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        );
      },
    ),
  );
}

Widget _libraryTile(BuildContext context, String section) {
  final (title, subtitle, icon) = switch (section) {
    'dsdh' => (
      tr('Đồ hình 3D', '3D diagrams'),
      tr('Tìm vùng phản chiếu trên mặt', 'Find facial reflex zones'),
      Icons.view_in_ar_rounded,
    ),
    'dspd' => (
      tr('Phác đồ 3D', '3D protocols'),
      tr('Tìm theo triệu chứng và nhóm', 'Search by symptom or group'),
      Icons.assignment_outlined,
    ),
    _ => (
      tr('Dưỡng sinh', 'Daily exercises'),
      tr('Xoa mặt và bài tập theo vùng', 'Face massage and guided exercises'),
      Icons.self_improvement_rounded,
    ),
  };
  return _LegacyActionTile(
    title: title,
    subtitle: subtitle,
    icon: icon,
    colors: const [Color(0xFF075951), Color(0xFF098779)],
    onTap: () => _openLibrary(context, section),
  );
}
