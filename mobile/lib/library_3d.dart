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

class _FeaturePage extends StatelessWidget {
  const _FeaturePage(this.section, {this.code, this.search = false});

  final String section;
  final String? code;
  final bool search;

  @override
  Widget build(BuildContext context) {
    final title = switch (section) {
      'tracuu' =>
        code == null
            ? tr('Tra Huyệt', 'Point lookup')
            : tr('Huyệt $code', 'Point $code'),
      'dsdh' => tr('Đồ Hình', 'Diagrams'),
      'dsinh' => tr('Dưỡng sinh', 'Daily exercises'),
      _ => search ? tr('Tra cứu', 'Lookup') : tr('Phác Đồ', 'Protocols'),
    };
    return Scaffold(
      appBar: AppBar(
        title: Text(title),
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
                    return switch (section) {
                      'dspd' => const _ProtocolListPageBody(),
                      'dsdh' => const _ReflexMapListPageBody(),
                      'tracuu' => _AcupointLookupPageBody(initialCode: code),
                      _ => Center(
                        child: Text(
                          tr(
                            'Thiết bị chưa hỗ trợ mô hình 3D.',
                            '3D is unavailable on this device.',
                          ),
                        ),
                      ),
                    };
                  }
                  final config = jsonEncode({
                    'section': section,
                    'search': search,
                    'code': code,
                    'health': profile?.map((c) => _conditionKeys[c]!).toList(),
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
  }
}

void _openFeature(
  BuildContext context,
  String section, {
  String? code,
  bool search = false,
}) {
  Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => _FeaturePage(section, code: code, search: search),
    ),
  );
}
