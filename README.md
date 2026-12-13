# CampusNav 校园通

面向保山学院师生与访客的校园地点查询和参考路线网站。当前收录 20 个地点，位置依据提供的学校平面图整理。道路连接与路程尚未实地核验，属于估算；实际出行请以现场道路与通行标识为准。学校占地面积约 70.9 万平方米是背景资料，不作为路程计算依据。

## 使用与维护

GitHub Pages 入口：https://primine-git.github.io/campusnav-baoshan/

源码仓库：https://github.com/Primine-git/campusnav-baoshan

选择起点和目的地即可查看路线；可以交换起终点、点击图上的地点设为起点，或通过“常用目的地”快速查询。原始平面图可在网页中打开。

项目采用静态网页，地点和道路共用两份 CSV。`data/places.csv` 的字段为 `id,name,x,y,category`，其中 x、y 是示意图百分比位置；`data/roads.csv` 的字段为 `from,to,meters`，道路按双向处理。后续取得实测数据后，应核对道路连通、位置与米数，再更新 CSV 并重新发布。上线前还需复核施工封闭、入口开放状态等变化。

在 Windows PowerShell 中运行 `./build.ps1` 可编译 C 语言路线核心、复制数据到 `dist/`，并同步 GitHub Pages 使用的 `docs/`；运行 `./test.ps1` 检查核心路线。运行 `./campusnav.exe --list` 查看地点编号，运行 `./campusnav.exe 0 2` 查询正大门到图书馆。网页可通过任意静态 HTTP 服务打开 `dist/`；直接双击 HTML 可能导致浏览器阻止 CSV 加载。

## 技术说明

C 核心使用结构体、邻接矩阵和 Dijkstra 算法。网页读取同一数据，以对应逻辑展示路线。不存在的边为 INF，自身距离为 0。当前数据中正大门至图书馆的参考路程为 930 米，属于估算值。修改 CSV 后运行 `build.ps1` 更新网页数据，并用 `test.ps1` 复核结果。
