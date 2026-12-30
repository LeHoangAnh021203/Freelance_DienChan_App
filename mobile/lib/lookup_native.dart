import 'dart:convert';
import 'package:url_launcher/url_launcher.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

WebViewController? _homeController;

void returnToFeatureHome() {
  _homeController?.runJavaScript(
    "window.dispatchEvent(new Event('dienchan-home'))",
  );
}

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

Widget libraryViewer(String config, ValueChanged<String> onAction) =>
    _Library(config, onAction);

class _Library extends StatefulWidget {
  const _Library(this.config, this.onAction);
  final ValueChanged<String> onAction;
  final String config;
  @override
  State<_Library> createState() => _LibraryState();
}

class _LibraryState extends State<_Library> {
  final controller = WebViewController();
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    if (identical(_homeController, controller)) _homeController = null;
    super.dispose();
  }

  Future<void> load() async {
    final config = jsonDecode(widget.config);
    final file = config['language'] == 'en' ? 'library_en.html' : 'library.html';
    if (config['section'] == 'nha') {
      _homeController = controller;
    }
    await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
    await controller.addJavaScriptChannel(
      'DienChanHost',
      onMessageReceived: (message) {
        if (mounted) widget.onAction(message.message);
      },
    );
    await controller.setNavigationDelegate(
      NavigationDelegate(
        onNavigationRequest: (request) async {
          final uri = Uri.parse(request.url);
          if (uri.scheme == 'tel') await launchUrl(uri);
          return uri.scheme == 'file' && uri.path.endsWith('/$file')
              ? NavigationDecision.navigate
              : NavigationDecision.prevent;
        },
        onPageFinished: (url) {
          if (mounted && Uri.parse(url).path.endsWith('/$file')) {
            controller.runJavaScript('window.startLibrary(${widget.config})');
          }
        },
      ),
    );
    await controller.loadFlutterAsset('assets/models/$file');
  }

  @override
  Widget build(BuildContext context) => WebViewWidget(controller: controller);
}
