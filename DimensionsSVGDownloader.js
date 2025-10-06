// ==UserScript==
// @name         Dimensions.com SVG Downloader
// @namespace    http://tampermonkey.net/
// @version      0.5
// @description  在dimensions.com网站的每个SVG图像右下角添加下载按钮，文件名与页面中的文件名一致
// @author       You
// @match        https://www.dimensions.com/*
// @grant        GM_download
// @grant        GM_xmlhttpRequest
// @connect      cdn.prod.website-files.com
// @connect      *
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    // 等待页面加载完成后执行
    function init() {
        console.log('SVG Downloader 初始化...');

        // 查找页面中所有的SVG元素和包含SVG的img元素
        const svgs = document.querySelectorAll('svg');
        const svgImages = document.querySelectorAll('img[src$=".svg"]');

        console.log('找到 ' + svgs.length + ' 个SVG元素');
        console.log('找到 ' + svgImages.length + ' 个SVG图片');

        svgs.forEach((svg, index) => {
            console.log('处理SVG元素 #' + index);
            addDownloadButtonToSVG(svg);
        });

        svgImages.forEach((img, index) => {
            console.log('处理SVG图片 #' + index + ': ' + img.src);
            addDownloadButtonToImage(img);
        });

        // 监听DOM变化，处理动态添加的元素
        const observer = new MutationObserver(mutations => {
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) { // 元素节点
                        if (node.tagName === 'svg') {
                            console.log('检测到新SVG元素');
                            addDownloadButtonToSVG(node);
                        } else if (node.tagName === 'IMG' && node.src && node.src.endsWith('.svg')) {
                            console.log('检测到新SVG图片: ' + node.src);
                            addDownloadButtonToImage(node);
                        }
                        // 检查新添加节点内的元素
                        const innerSvgs = node.querySelectorAll ? node.querySelectorAll('svg') : [];
                        const innerSvgImages = node.querySelectorAll ? node.querySelectorAll('img[src$=".svg"]') : [];
                        innerSvgs.forEach(svg => addDownloadButtonToSVG(svg));
                        innerSvgImages.forEach(img => addDownloadButtonToImage(img));
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // 获取SVG相关的文件名
    function getFileNameFromElement(element) {
        // 尝试从父元素或相关元素获取文件名
        let fileName = 'image';

        // 查找包含文件名的相关元素
        const parent = element.closest('.download-item, .item, .dimension-item, .card, .element, .drawing, .product');
        if (parent) {
            // 尝试获取标题或名称
            const titleElement = parent.querySelector('.title, .name, h1, h2, h3, h4, h5, .heading, .product-title');
            if (titleElement && titleElement.textContent.trim()) {
                fileName = titleElement.textContent.trim();
            } else {
                // 尝试从alt属性获取
                if (element.alt) {
                    fileName = element.alt;
                } else if (element.title) {
                    fileName = element.title;
                }
            }
        } else {
            // 如果没有找到父容器，尝试从alt或title属性获取
            if (element.alt) {
                fileName = element.alt;
            } else if (element.title) {
                fileName = element.title;
            }
        }

        // 如果是img元素，尝试从src获取文件名
        if (element.src) {
            try {
                const url = new URL(element.src);
                const pathname = url.pathname;
                const nameFromUrl = pathname.substring(pathname.lastIndexOf('/') + 1, pathname.lastIndexOf('.'));
                if (nameFromUrl && nameFromUrl.length > 3) {
                    fileName = nameFromUrl;
                }
            } catch (e) {
                console.log('解析URL失败: ', e);
            }
        }

        // 清理文件名，移除非法字符
        fileName = fileName.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim();
        if (!fileName) {
            fileName = 'image';
        }

        return fileName;
    }

    // 为SVG元素添加下载按钮
    function addDownloadButtonToSVG(svg) {
        // 避免重复添加按钮
        if (svg.parentNode && svg.parentNode.classList.contains('svg-container')) {
            return;
        }

        // 创建包含SVG和按钮的容器
        const container = document.createElement('div');
        container.classList.add('svg-container');
        container.style.position = 'relative';
        container.style.display = 'inline-block';

        // 如果SVG有宽度和高度，设置容器尺寸
        if (svg.width.baseVal && svg.height.baseVal) {
            container.style.width = svg.width.baseVal.value + 'px';
            container.style.height = svg.height.baseVal.value + 'px';
        }

        // 将SVG包装在容器中
        if (svg.parentNode) {
            svg.parentNode.insertBefore(container, svg);
        }
        container.appendChild(svg);

        // 创建下载按钮
        const downloadButton = document.createElement('button');
        downloadButton.textContent = '⬇';
        downloadButton.style.position = 'absolute';
        downloadButton.style.right = '5px';
        downloadButton.style.bottom = '5px';
        downloadButton.style.zIndex = '1000';
        downloadButton.style.backgroundColor = '#007bff';
        downloadButton.style.color = 'white';
        downloadButton.style.border = 'none';
        downloadButton.style.borderRadius = '3px';
        downloadButton.style.cursor = 'pointer';
        downloadButton.style.fontSize = '12px';
        downloadButton.style.padding = '2px 6px';
        downloadButton.style.opacity = '0.7';
        downloadButton.style.transition = 'opacity 0.3s';

        // 鼠标悬停时显示按钮
        downloadButton.addEventListener('mouseenter', () => {
            downloadButton.style.opacity = '1';
        });

        downloadButton.addEventListener('mouseleave', () => {
            downloadButton.style.opacity = '0.7';
        });

        // 下载功能
        downloadButton.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('点击SVG下载按钮');

            // 获取SVG的序列化字符串
            const serializer = new XMLSerializer();
            let svgString = serializer.serializeToString(svg);

            // 添加必要的XML声明和DOCTYPE（如果不存在）
            if (!svgString.startsWith('<?xml')) {
                svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
            }

            // 添加DOCTYPE（如果不存在）
            if (!svgString.includes('<!DOCTYPE svg')) {
                svgString = svgString.replace('<svg', '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n<svg');
            }

            // 获取文件名
            const fileName = getFileNameFromElement(svg);
            console.log('SVG文件名: ' + fileName);

            // 创建Blob对象
            const blob = new Blob([svgString], { type: 'image/svg+xml' });

            // 创建下载链接
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName + '.svg';

            // 触发下载
            document.body.appendChild(a);
            a.click();

            // 清理
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);
        });

        container.appendChild(downloadButton);
    }

    // 为SVG图片添加下载按钮
    function addDownloadButtonToImage(img) {
        // 避免重复添加按钮
        if (img.parentNode && img.parentNode.classList.contains('svg-img-container')) {
            return;
        }

        // 创建包含图片和按钮的容器
        const container = document.createElement('div');
        container.classList.add('svg-img-container');
        container.style.position = 'relative';
        container.style.display = 'inline-block';

        // 设置容器尺寸
        if (img.width && img.height) {
            container.style.width = img.width + 'px';
            container.style.height = img.height + 'px';
        }

        // 将图片包装在容器中
        if (img.parentNode) {
            img.parentNode.insertBefore(container, img);
        }
        container.appendChild(img);

        // 创建下载按钮
        const downloadButton = document.createElement('button');
        downloadButton.textContent = '⬇';
        downloadButton.style.position = 'absolute';
        downloadButton.style.right = '5px';
        downloadButton.style.bottom = '5px';
        downloadButton.style.zIndex = '1000';
        downloadButton.style.backgroundColor = '#007bff';
        downloadButton.style.color = 'white';
        downloadButton.style.border = 'none';
        downloadButton.style.borderRadius = '3px';
        downloadButton.style.cursor = 'pointer';
        downloadButton.style.fontSize = '12px';
        downloadButton.style.padding = '2px 6px';
        downloadButton.style.opacity = '0.7';
        downloadButton.style.transition = 'opacity 0.3s';

        // 鼠标悬停时显示按钮
        downloadButton.addEventListener('mouseenter', () => {
            downloadButton.style.opacity = '1';
        });

        downloadButton.addEventListener('mouseleave', () => {
            downloadButton.style.opacity = '0.7';
        });

        // 下载功能
        downloadButton.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('点击SVG图片下载按钮: ' + img.src);

            const fileName = getFileNameFromElement(img);
            console.log('图片文件名: ' + fileName);

            // 使用GM_download下载文件
            try {
                if (typeof GM_download !== 'undefined') {
                    console.log('使用GM_download下载');

                    // 确保文件名以.svg结尾
                    const fullFileName = fileName.endsWith('.svg') ? fileName : fileName + '.svg';

                    const downloadObj = GM_download({
                        url: img.src,
                        name: fullFileName,
                        onload: function(response) {
                            console.log('SVG下载成功: ' + fullFileName, response);
                        },
                        onerror: function(error) {
                            console.error('SVG下载失败: ', error);
                            // 检查错误类型
                            if (error && error.error) {
                                switch (error.error) {
                                    case 'not_whitelisted':
                                        console.error('文件扩展名未被白名单允许，请在Tampermonkey设置中添加.svg扩展名');
                                        // 尝试使用.xml扩展名作为备选
                                        const xmlFileName = fileName.endsWith('.xml') ? fileName : fileName + '.xml';
                                        GM_download({
                                            url: img.src,
                                            name: xmlFileName,
                                            onload: function(response) {
                                                console.log('XML下载成功: ' + xmlFileName);
                                            },
                                            onerror: function(error) {
                                                console.error('XML下载也失败: ', error);
                                                downloadSVGWithFetch(img.src, fileName);
                                            }
                                        });
                                        break;
                                    case 'not_enabled':
                                        console.error('下载功能未启用');
                                        downloadSVGWithFetch(img.src, fileName);
                                        break;
                                    case 'not_permitted':
                                        console.error('没有下载权限');
                                        downloadSVGWithFetch(img.src, fileName);
                                        break;
                                    default:
                                        downloadSVGWithFetch(img.src, fileName);
                                }
                            } else {
                                downloadSVGWithFetch(img.src, fileName);
                            }
                        },
                        ontimeout: function() {
                            console.error('SVG下载超时');
                            downloadSVGWithFetch(img.src, fileName);
                        }
                    });
                    console.log('下载对象: ', downloadObj);
                } else {
                    console.log('GM_download不可用，使用fetch');
                    downloadSVGWithFetch(img.src, fileName);
                }
            } catch (error) {
                console.error('下载过程中出错: ', error);
                downloadSVGWithFetch(img.src, fileName);
            }
        });

        container.appendChild(downloadButton);
    }

    // 使用fetch下载SVG
    function downloadSVGWithFetch(svgUrl, fileName) {
        console.log('使用GM_xmlhttpRequest下载: ' + svgUrl);
        // 使用GM_xmlhttpRequest绕过跨域限制
        if (typeof GM_xmlhttpRequest !== 'undefined') {
            try {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: svgUrl,
                    onload: function(response) {
                        console.log('GM_xmlhttpRequest成功');
                        try {
                            const blob = new Blob([response.responseText], { type: 'image/svg+xml' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = fileName + '.svg';
                            document.body.appendChild(a);
                            a.click();
                            setTimeout(() => {
                                document.body.removeChild(a);
                                URL.revokeObjectURL(url);
                            }, 100);
                        } catch (e) {
                            console.error('创建下载链接失败: ', e);
                        }
                    },
                    onerror: function(error) {
                        console.error('GM_xmlhttpRequest失败: ', error);
                        // 最后的备选方案：在新窗口中打开
                        window.open(svgUrl, '_blank');
                    },
                    ontimeout: function() {
                        console.error('GM_xmlhttpRequest超时');
                        window.open(svgUrl, '_blank');
                    }
                });
            } catch (e) {
                console.error('GM_xmlhttpRequest调用失败: ', e);
                window.open(svgUrl, '_blank');
            }
        } else {
            console.log('GM_xmlhttpRequest不可用，使用window.open');
            // 最后的备选方案：在新窗口中打开
            window.open(svgUrl, '_blank');
        }
    }

    // 页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
