part of 'main.dart';

const _healthProfileKey = 'health_conditions_v1';

/// Tình trạng sức khỏe người dùng tự khai. Chỉ lưu trên máy, không gửi máy chủ.
/// null = chưa khai; tập rỗng = đã khai là không có tình trạng nào.
final ValueNotifier<Set<HealthCondition>?> healthProfile = ValueNotifier(null);

void _loadHealthProfile(SharedPreferences preferences) {
  final raw = preferences.get(_healthProfileKey);
  if (raw is! List) {
    healthProfile.value = null;
    return;
  }
  healthProfile.value = {
    for (final condition in HealthCondition.values)
      if (raw.contains(condition.name)) condition,
  };
}

Future<void> _saveHealthProfile(Set<HealthCondition>? conditions) async {
  final preferences = await SharedPreferences.getInstance();
  final saved = conditions == null
      ? await preferences.remove(_healthProfileKey)
      : await preferences.setStringList(_healthProfileKey, [
          for (final condition in conditions) condition.name,
        ]);
  if (!saved) throw StateError('Unable to save health profile');
  healthProfile.value = conditions;
}

extension _SelfCareProtocolText on SelfCareProtocol {
  String get title => tr(titleVi, titleEn);
  String get howTo => tr(howToVi, howToEn);
  List<String> get redFlags => isEnglish ? redFlagsEn : redFlagsVi;
  String get categoryLabel {
    for (final category in _dienChanCategories) {
      if (category.id == categoryId) return category.title;
    }
    return categoryId;
  }
}

String _sideLabel(PointSide side) => switch (side) {
  PointSide.both => tr('Làm cả hai bên', 'Do both sides'),
  PointSide.right => tr(
    'Chỉ bên phải mặt bạn',
    'Only the right side of your face',
  ),
  PointSide.left => tr(
    'Chỉ bên trái mặt bạn',
    'Only the left side of your face',
  ),
};

String _pointSideLabel(ProtocolPoint point) {
  final midline = bqcGridReferences[point.code]?.column == 'O';
  return midline
      ? tr('Trên đường giữa mặt', 'On the midline of the face')
      : _sideLabel(point.side);
}

Future<void> _callEmergency(BuildContext context) async {
  var opened = false;
  try {
    opened = await launchUrl(
      Uri(scheme: 'tel', path: '115'),
      mode: LaunchMode.externalApplication,
    );
  } catch (_) {
    opened = false;
  }
  if (!opened && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          tr(
            'Không mở được trình gọi điện. Hãy tự bấm số 115.',
            'Could not open the phone app. Dial 115 in Vietnam or your local emergency number.',
          ),
        ),
      ),
    );
  }
}

class _EmergencyCard extends StatelessWidget {
  const _EmergencyCard();

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0xFFA3211A), width: 2),
      ),
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        leading: const Icon(
          Icons.emergency_outlined,
          color: Color(0xFFA3211A),
          size: 30,
        ),
        title: Text(
          tr('Gọi cấp cứu 115', 'Call 115 (Vietnam emergency)'),
          style: const TextStyle(
            fontWeight: FontWeight.w800,
            color: Color(0xFFA3211A),
          ),
        ),
        subtitle: Text(
          tr(
            'Ngất xỉu, đau ngực, khó thở, méo miệng, yếu liệt, nói khó',
            'Fainting, chest pain, trouble breathing, drooping face, weakness, trouble speaking',
          ),
        ),
        onTap: () => _callEmergency(context),
      ),
    );
  }
}

class _WarningBox extends StatelessWidget {
  const _WarningBox({required this.warnings, this.title});

  final List<PointWarning> warnings;
  final String? title;

  @override
  Widget build(BuildContext context) {
    final forbidden = warnings.any((warning) => warning.forbidden);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: forbidden ? const Color(0xFFFFE3DF) : const Color(0xFFFFF0D2),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (title != null) ...[
            Text(title!, style: const TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
          ],
          for (final warning in warnings)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text(
                tr(warning.vi, warning.en),
                style: const TextStyle(height: 1.4, fontSize: 15.5),
              ),
            ),
        ],
      ),
    );
  }
}

/// Khai tình trạng sức khỏe để app nhắc đúng huyệt cần tránh.
class _HealthProfilePage extends StatefulWidget {
  const _HealthProfilePage();

  @override
  State<_HealthProfilePage> createState() => _HealthProfilePageState();
}

class _HealthProfilePageState extends State<_HealthProfilePage> {
  late final Set<HealthCondition> _selected = {...?healthProfile.value};
  late bool _none = healthProfile.value?.isEmpty ?? false;
  bool _saving = false;

  Future<void> _save(Set<HealthCondition>? conditions) async {
    setState(() => _saving = true);
    try {
      await _saveHealthProfile(conditions);
      if (mounted) Navigator.pop(context);
    } catch (_) {
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            tr(
              'Chưa lưu được trên máy. Bạn thử lại giúp.',
              'Could not save on this device. Please try again.',
            ),
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final ready = _none || _selected.isNotEmpty;
    return Scaffold(
      backgroundColor: const Color(0xFFF6FAF4),
      appBar: AppBar(
        title: Text(tr('Tình trạng sức khỏe', 'Health conditions')),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: FilledButton(
            onPressed: ready && !_saving ? () => _save({..._selected}) : null,
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF1D5C45),
              minimumSize: const Size.fromHeight(54),
            ),
            child: Text(
              tr('Lưu', 'Save'),
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
            ),
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            tr(
              'Bạn có đang gặp tình trạng nào không?',
              'Do any of these apply to you?',
            ),
            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 22),
          ),
          const SizedBox(height: 6),
          Text(
            tr(
              'App dùng câu trả lời để nhắc khi gặp huyệt bạn cần tránh. Thông tin chỉ lưu trên máy này.',
              'The app uses your answer to warn you about points to avoid. It is stored only on this device.',
            ),
            style: const TextStyle(fontSize: 16, height: 1.4),
          ),
          const SizedBox(height: 12),
          for (final condition in HealthCondition.values)
            CheckboxListTile(
              value: _selected.contains(condition),
              title: Text(
                tr(condition.vi, condition.en),
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                ),
              ),
              controlAffinity: ListTileControlAffinity.leading,
              onChanged: (checked) => setState(() {
                if (checked ?? false) {
                  _selected.add(condition);
                  _none = false;
                } else {
                  _selected.remove(condition);
                }
              }),
            ),
          CheckboxListTile(
            value: _none,
            title: Text(
              tr('Không có tình trạng nào', 'None of these'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
            ),
            controlAffinity: ListTileControlAffinity.leading,
            onChanged: (checked) => setState(() {
              _none = checked ?? false;
              if (_none) _selected.clear();
            }),
          ),
          if (healthProfile.value != null)
            TextButton(
              onPressed: _saving ? null : () => _save(null),
              child: Text(
                tr('Xóa thông tin này khỏi máy', 'Delete this from the device'),
              ),
            ),
        ],
      ),
    );
  }
}

Future<bool> _promptHealthProfile(
  BuildContext context, {
  bool registering = false,
}) async {
  if (healthProfile.value != null) return true;
  return await showDialog<bool>(
        context: context,
        builder: (_) => _HealthPrompt(registering: registering),
      ) ??
      false;
}

class _HealthPrompt extends StatefulWidget {
  const _HealthPrompt({required this.registering});
  final bool registering;
  @override
  State<_HealthPrompt> createState() => _HealthPromptState();
}

class _HealthPromptState extends State<_HealthPrompt> {
  static const teal = Color(0xFF085D52);
  final selected = <HealthCondition>{};
  bool saving = false;
  bool failed = false;

  Future<void> save(Set<HealthCondition> values) async {
    if (saving) return;
    setState(() {
      saving = true;
      failed = false;
    });
    try {
      await _saveHealthProfile(values);
      if (mounted) Navigator.pop(context, true);
    } catch (_) {
      if (mounted) {
        setState(() {
          saving = false;
          failed = true;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !saving,
      child: Dialog(
        backgroundColor: Colors.white,
        insetPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 6, 0),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        tr('Trước khi bắt đầu', 'Before you start'),
                        style: const TextStyle(
                          color: Color(0xFF12332E),
                          fontSize: 23,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    IconButton(
                      onPressed: saving
                          ? null
                          : () => Navigator.pop(context, false),
                      tooltip: tr('Đóng', 'Close'),
                      icon: const Icon(Icons.close),
                    ),
                  ],
                ),
              ),
              Flexible(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(18, 6, 18, 4),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        tr(
                          'Bạn có đang gặp tình trạng nào không?',
                          'Do any of these apply to you?',
                        ),
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        tr(
                          'App dùng thông tin này để nhắc những huyệt bạn cần tránh. Chỉ hỏi một lần và chỉ lưu trên máy này.',
                          'Your answers help flag points to avoid. We ask once and store them only on this device.',
                        ),
                        style: const TextStyle(fontSize: 15, height: 1.35),
                      ),
                      const SizedBox(height: 14),
                      OutlinedButton(
                        onPressed: saving ? null : () => save({}),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: teal,
                          minimumSize: const Size.fromHeight(50),
                          side: const BorderSide(color: teal, width: 1.6),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                        ),
                        child: Text(
                          tr(
                            'Tôi không có tình trạng nào',
                            'None of these apply to me',
                          ),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        tr('Nếu có, chọn ở đây', 'Select all that apply'),
                        style: const TextStyle(
                          color: Color(0xFF46625E),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      for (final item in HealthCondition.values)
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Material(
                            color: selected.contains(item)
                                ? const Color(0xFFE1F4EE)
                                : Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(13),
                              side: BorderSide(
                                color: selected.contains(item)
                                    ? teal
                                    : const Color(0xFFC4D6D2),
                                width: 1.4,
                              ),
                            ),
                            child: CheckboxListTile(
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 8,
                              ),
                              controlAffinity: ListTileControlAffinity.leading,
                              activeColor: teal,
                              checkboxShape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(5),
                              ),
                              value: selected.contains(item),
                              title: Text(
                                tr(item.vi, item.en),
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              onChanged: saving
                                  ? null
                                  : (value) => setState(() {
                                      if (value == true) {
                                        selected.add(item);
                                      } else {
                                        selected.remove(item);
                                      }
                                    }),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              if (failed)
                Text(
                  tr(
                    'Chưa lưu được. Vui lòng thử lại.',
                    'Could not save. Please try again.',
                  ),
                  style: const TextStyle(color: Colors.red),
                ),
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 10, 18, 12),
                child: Column(
                  children: [
                    FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: teal,
                        minimumSize: const Size.fromHeight(50),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(13),
                        ),
                      ),
                      onPressed: saving || selected.isEmpty
                          ? null
                          : () => save({...selected}),
                      child: Text(
                        tr('Lưu hồ sơ', 'Save profile'),
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    if (widget.registering)
                      TextButton(
                        onPressed: saving
                            ? null
                            : () => Navigator.pop(context, true),
                        child: Text(tr('Để sau', 'Not now')),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

Future<void> _openHealthProfile(BuildContext context) async {
  if (healthProfile.value == null) {
    await _promptHealthProfile(context);
    return;
  }
  await Navigator.push<void>(
    context,
    MaterialPageRoute(builder: (_) => const _HealthProfilePage()),
  );
}

/// Khai sức khỏe (lần đầu) → hỏi dấu hiệu cần đi khám → mở phiên day huyệt.
Future<void> _startGuidedSession(
  BuildContext context,
  SelfCareProtocol protocol,
) async {
  if (healthProfile.value == null) {
    await _openHealthProfile(context);
    if (healthProfile.value == null || !context.mounted) return;
  }
  final hasRedFlag = await showDialog<bool>(
    context: context,
    builder: (dialogContext) => AlertDialog(
      title: Text(
        tr(
          'Bạn có dấu hiệu nào dưới đây không?',
          'Do you have any of these signs?',
        ),
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final sign in protocol.redFlags)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text(
                  '•  $sign',
                  style: const TextStyle(fontSize: 17, height: 1.35),
                ),
              ),
          ],
        ),
      ),
      actionsOverflowButtonSpacing: 8,
      actions: [
        OutlinedButton(
          onPressed: () => Navigator.pop(dialogContext, true),
          child: Text(tr('Có dấu hiệu này', 'Yes, I do')),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(dialogContext, false),
          child: Text(tr('Không có, bắt đầu', 'No, start')),
        ),
      ],
    ),
  );
  if (hasRedFlag == null || !context.mounted) return;
  if (hasRedFlag) {
    await _showSeeDoctorDialog(context, urgent: protocol.urgent);
    return;
  }
  await Navigator.push<void>(
    context,
    MaterialPageRoute(builder: (_) => _GuidedSessionPage(protocol: protocol)),
  );
}

Future<void> _showSeeDoctorDialog(
  BuildContext context, {
  required bool urgent,
}) => showDialog<void>(
  context: context,
  builder: (dialogContext) => AlertDialog(
    title: Text(tr('Bạn nên đi khám trước', 'Please see a doctor first')),
    content: Text(
      urgent
          ? tr(
              'Dấu hiệu này có thể là cấp cứu. Đau dữ dội đột ngột, khó thở, đau ngực, yếu liệt hoặc nói khó thì gọi 115 ngay.',
              'This may be an emergency. For sudden severe pain, trouble breathing, chest pain, weakness or trouble speaking, call 115 (Vietnam) or your local emergency number now.',
            )
          : tr(
              'Dấu hiệu này cần bác sĩ tìm nguyên nhân. Nặng lên nhanh thì gọi 115. Diện Chẩn chỉ hỗ trợ thêm, không thay việc khám và thuốc.',
              'A doctor needs to find the cause. If it gets worse quickly, call 115 (Vietnam) or your local emergency number. Dien Chan does not replace medical care.',
            ),
      style: const TextStyle(fontSize: 17, height: 1.4),
    ),
    actions: [
      TextButton(
        onPressed: () => _callEmergency(dialogContext),
        child: Text(tr('Gọi 115', 'Call 115')),
      ),
      FilledButton(
        onPressed: () => Navigator.pop(dialogContext),
        child: Text(tr('Đã hiểu', 'I understand')),
      ),
    ],
  ),
);

class _GuidedSessionPage extends StatefulWidget {
  const _GuidedSessionPage({required this.protocol});

  final SelfCareProtocol protocol;

  @override
  State<_GuidedSessionPage> createState() => _GuidedSessionPageState();
}

class _GuidedSessionPageState extends State<_GuidedSessionPage> {
  final _accepted = <String>{};
  final _skipped = <String>{};
  int _index = 0;
  int _remaining = secondsPerPoint;
  DateTime? _deadline;
  Timer? _timer;
  bool _done = false;
  int? _feeling;

  List<ProtocolPoint> get _points => widget.protocol.points;
  bool get _running => _deadline != null;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) unawaited(_enter(0));
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _stopTimer() {
    _timer?.cancel();
    _timer = null;
    _deadline = null;
  }

  /// Mở huyệt thứ [index]. Huyệt cần tránh thì bật cảnh báo trước; chọn bỏ
  /// qua sẽ sang huyệt kế tiếp.
  Future<void> _enter(int index) async {
    var next = index;
    while (next < _points.length) {
      _stopTimer();
      setState(() {
        _index = next;
        _remaining = secondsPerPoint;
      });
      final code = _points[next].code;
      final warnings = acupointWarnings(code, healthProfile.value ?? const {});
      if (warnings.isEmpty || _accepted.contains(code)) return;
      final proceed = await _confirmPoint(code, warnings);
      if (!mounted) return;
      if (proceed) {
        _accepted.add(code);
        _skipped.remove(code);
        return;
      }
      _skipped.add(code);
      next++;
    }
    _stopTimer();
    setState(() => _done = true);
  }

  Future<bool> _confirmPoint(String code, List<PointWarning> warnings) async {
    final forbidden = warnings.any((warning) => warning.forbidden);
    final proceed = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => AlertDialog(
        title: Text(tr('Lưu ý huyệt $code', 'Warning for point $code')),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _WarningBox(warnings: warnings),
              const SizedBox(height: 10),
              Text(
                forbidden
                    ? tr(
                        'App sẽ bỏ qua huyệt này.',
                        'The app will skip this point.',
                      )
                    : tr(
                        'Nếu chưa hỏi bác sĩ hoặc người hướng dẫn, bạn nên bỏ qua huyệt này.',
                        'If you have not asked a doctor or instructor, please skip this point.',
                      ),
                style: const TextStyle(fontSize: 16, height: 1.4),
              ),
            ],
          ),
        ),
        actionsOverflowButtonSpacing: 8,
        actions: [
          if (!forbidden)
            OutlinedButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: Text(tr('Tôi hiểu, vẫn làm', 'I understand, continue')),
            ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: Text(tr('Bỏ qua huyệt này', 'Skip this point')),
          ),
        ],
      ),
    );
    return proceed ?? false;
  }

  void _toggleTimer() {
    if (_running) {
      setState(_stopTimer);
      return;
    }
    if (_remaining == 0) _remaining = secondsPerPoint;
    setState(() {
      _deadline = DateTime.now().add(Duration(seconds: _remaining));
    });
    _timer = Timer.periodic(const Duration(milliseconds: 250), (_) => _tick());
  }

  void _tick() {
    final deadline = _deadline;
    if (deadline == null || !mounted) return;
    final left = deadline.difference(DateTime.now()).inMilliseconds;
    final seconds = left <= 0 ? 0 : (left / 1000).ceil();
    if (seconds == _remaining) return;
    setState(() {
      _remaining = seconds;
      if (seconds == 0) _stopTimer();
    });
    if (seconds == 0) {
      unawaited(HapticFeedback.heavyImpact());
      unawaited(SystemSound.play(SystemSoundType.alert));
    }
  }

  void _previous() {
    var previous = _index - 1;
    while (previous >= 0 && _skipped.contains(_points[previous].code)) {
      previous--;
    }
    if (previous >= 0) unawaited(_enter(previous));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF6FAF4),
      appBar: AppBar(title: Text(widget.protocol.title)),
      body: SafeArea(child: _done ? _buildResult() : _buildStep()),
    );
  }

  Widget _buildStep() {
    final point = _points[_index];
    final code = point.code;
    final notes = [
      ...acupointWarnings(code, healthProfile.value ?? const {}),
      ?acupointGentleNote(code),
    ];
    final timerLabel = _running
        ? tr('Tạm dừng', 'Pause')
        : _remaining == 0
        ? tr('Làm lại 30 giây', 'Repeat 30 seconds')
        : _remaining == secondsPerPoint
        ? tr('Bấm giờ', 'Start timer')
        : tr('Tiếp tục', 'Resume');
    return Column(
      children: [
        LinearProgressIndicator(
          value: (_index + 1) / _points.length,
          minHeight: 6,
          color: const Color(0xFF1D5C45),
          backgroundColor: const Color(0xFFD5DDD7),
        ),
        Expanded(
          child: Face3DPage(
            key: ValueKey('guided-$code'),
            embedded: true,
            markers: _faceMarkersFor(_acupointsForCodes([code])),
            highlightCode: code,
            showLabels: true,
          ),
        ),
        Flexible(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr(
                              'Huyệt $code (${_index + 1}/${_points.length})',
                              'Point $code (${_index + 1}/${_points.length})',
                            ),
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 22,
                            ),
                          ),
                          Text(
                            acupointLocationLabel(code),
                            style: const TextStyle(fontSize: 17, height: 1.35),
                          ),
                          Text(
                            _pointSideLabel(point),
                            style: const TextStyle(
                              fontSize: 15.5,
                              color: Color(0xFF46625E),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      '$_remaining',
                      key: const ValueKey('guided-seconds'),
                      style: const TextStyle(
                        fontWeight: FontWeight.w900,
                        fontSize: 52,
                        height: 1,
                        color: Color(0xFF1D5C45),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: _toggleTimer,
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFFFFC24B),
                    foregroundColor: const Color(0xFF12302D),
                    minimumSize: const Size.fromHeight(54),
                  ),
                  child: Text(
                    timerLabel,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 18,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    if (_index > 0) ...[
                      Expanded(
                        child: OutlinedButton(
                          onPressed: _previous,
                          style: OutlinedButton.styleFrom(
                            minimumSize: const Size.fromHeight(52),
                          ),
                          child: Text(tr('Trước', 'Back')),
                        ),
                      ),
                      const SizedBox(width: 8),
                    ],
                    Expanded(
                      flex: 2,
                      child: FilledButton(
                        onPressed: () => unawaited(_enter(_index + 1)),
                        style: FilledButton.styleFrom(
                          backgroundColor: const Color(0xFF1D5C45),
                          minimumSize: const Size.fromHeight(52),
                        ),
                        child: Text(
                          _index + 1 < _points.length
                              ? tr('Huyệt tiếp theo', 'Next point')
                              : tr('Làm xong', 'Finish'),
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                  ],
                ),
                if (notes.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  _WarningBox(warnings: notes),
                ],
                const SizedBox(height: 10),
                Text(
                  tr(
                    'Ấn vừa phải, không để trầy da. Đau quá, chóng mặt hoặc khó chịu thì dừng ngay.',
                    'Press moderately and do not scratch the skin. Stop at once if it hurts too much or you feel dizzy or unwell.',
                  ),
                  style: const TextStyle(
                    fontSize: 14.5,
                    color: Color(0xFF46625E),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildResult() {
    final options = [
      (
        tr('Dễ chịu hơn nhiều', 'Much better'),
        tr(
          'Tốt rồi, dừng ở đây. Làm quá nhiều có thể đau thêm.',
          'Good. Stop here. Doing too much can make it sore.',
        ),
      ),
      (
        tr('Dễ chịu hơn một chút', 'A little better'),
        tr(
          'Bạn có thể làm thêm một lượt ngắn, rồi xem lại cảm giác.',
          'You may do one more short round, then check how you feel.',
        ),
      ),
      (
        tr('Vẫn như cũ', 'No change'),
        tr(
          'Hôm nay dừng ở đây. Vài lần vẫn vậy thì hỏi người hướng dẫn hoặc bác sĩ.',
          'Stop for today. If nothing changes after a few sessions, ask an instructor or a doctor.',
        ),
      ),
      (
        tr('Khó chịu hơn', 'Worse'),
        tr(
          'Dừng ngay và nghỉ. Nặng lên hoặc không hết thì đi khám.',
          'Stop now and rest. See a doctor if it gets worse or does not go away.',
        ),
      ),
    ];
    final feeling = _feeling;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          tr('Bây giờ bạn thấy thế nào?', 'How do you feel now?'),
          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 22),
        ),
        const SizedBox(height: 12),
        for (final (index, option) in options.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: feeling == index
                ? FilledButton(
                    onPressed: () {},
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF1D5C45),
                      minimumSize: const Size.fromHeight(54),
                    ),
                    child: Text(option.$1),
                  )
                : OutlinedButton(
                    onPressed: () => setState(() => _feeling = index),
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size.fromHeight(54),
                    ),
                    child: Text(option.$1),
                  ),
          ),
        if (feeling != null) ...[
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Text(
              options[feeling].$2,
              style: const TextStyle(fontSize: 17, height: 1.4),
            ),
          ),
          FilledButton.icon(
            onPressed: () => _showJournalEditor(
              context,
              initialTitle:
                  '${widget.protocol.title}: ${options[feeling].$1.toLowerCase()}',
            ),
            icon: const Icon(Icons.edit_note_rounded),
            label: Text(tr('Ghi vào nhật ký', 'Write in journal')),
          ),
        ],
        if (_skipped.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text(
              tr(
                'Đã bỏ qua huyệt ${_skipped.join(', ')}.',
                'Skipped points: ${_skipped.join(', ')}.',
              ),
            ),
          ),
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: Text(tr('Đóng', 'Close')),
        ),
      ],
    );
  }
}
