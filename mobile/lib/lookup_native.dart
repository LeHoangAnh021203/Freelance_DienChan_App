import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

bool get lookupAvailable => WebViewPlatform.instance != null;
Widget lookupViewer(String data) => _Viewer(data);

class _Viewer extends StatefulWidget {
  const _Viewer(this.data);
  final String data;
  @override
  State<_Viewer> createState() => _ViewerState();
}

class _ViewerState extends State<_Viewer> {
  late final WebViewController controller;
  bool ready = false;
  void sync() {
    if (ready && mounted) {
      controller.runJavaScript(
        'location.replace("#"+encodeURIComponent(${jsonEncode(widget.data)}))',
      );
    }
  }

  @override
  void initState() {
    super.initState();
    controller = WebViewController();
    load();
  }

  Future<void> load() async {
    await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
    await controller.setNavigationDelegate(
      NavigationDelegate(
        onPageFinished: (_) {
          ready = true;
          sync();
        },
      ),
    );
    await controller.loadFlutterAsset('assets/models/lookup.html');
  }

  @override
  void didUpdateWidget(_Viewer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.data != widget.data) sync();
  }

  @override
  Widget build(BuildContext context) => WebViewWidget(controller: controller);
}
