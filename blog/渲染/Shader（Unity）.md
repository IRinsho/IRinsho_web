---
tags:
  - 渲染_Unity
date: 2026-12-17
draft: true
---
>可阅读Shader 整体结构概述 - Sophyne的文章 - 知乎
https://zhuanlan.zhihu.com/p/2048424077174519173
本文只是学习记录的拙劣模仿
# Shader基础结构框架
## 构建ShaderLab
### 声明Shader的名字
```shader
Shader "irinsho/ToonbaseTest"//声明Shader在Material的选择菜单中的名字
```
- **unity**识别的是代码中的名字而不是文件名字 例如如果文件命名是“Test/ToonBaseTesst”，在**Material**的菜单里面还是**irinsho/ToonbaseTest。**
---
### Shader包含
> **Properties**,**SubShader**
> 在SubShader里面还包含**Pass**
> 在Pass里面还有**渲染设置**，**HLSLPROGRAM**--**ENDHLSL**，以及对**顶点vertex、片元fragment的声明**
- **Properties**
	- 是将Shader可编辑的参数暴露在Material面板里面
```shader
Shader "irinsho/ToonbaseTest"
{
	Properties //声明一个候选渲染方案 结构搭建 ShaderLab
	{
		[MainTexture] _BaseMap("Albedo", 2D) = "white" {}  
		[MainColor] _BaseColor("Tint", Color) = (1,1,1,1)  
		[Normal] _DetailNormalMap("法线贴图", 2D) = "bump" {}
		.........
	}
	
}

```
- **SubShader**
```shader
SubShader
{
	Tags 
	{ 
		"RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry"
	}
}
```
---
#### SubShader中的**Pass**内容
- **Pass**是Shader的核心
	简单来说
	1. Pass是一个绘制流程 GPU通过多次绘制得到成品 (可以联想到板绘 第一遍上灰底 第二遍铺固有色 第三遍上高光.......)
	2. Pass里面包含 [ShaderLab]渲染状态设置和[HLSL]（GPU 代码）
- 知乎外链（Pass 整体结构概述 - Sophyne的文章 - 知乎
https://zhuanlan.zhihu.com/p/2049258987632310204）
- [Pass整体概述(Shader的核心)](Pass整体概述(Shader的核心).md)
- 一次完整的 GPU 渲染流程，物体每次经过**pass**，就会被绘制一次
---
##### 渲染状态设置
```shader
Pass  
{  
    Name "Outline"  
    Tags { "LightMode"="SRPDefaultUnlit" }  
    //渲染设置.  
    Cull Front  
    ZWrite Off    
    ZTest LEqual    
    ColorMask RGB  
    //......  
    HLSLPROGRAM
    ...........
    ENDHLSL  
}
```
> **Cull** 剔除
> **ZTest** 深度测试
> **ZWrite** 深度写入
> **Blend** 混合
> **ColorMask** 控制颜色通道RGBA写入
1. **Cull**
	1. 模型是由基本图元 **三角形**构成的 每个三角形分为**正面(front)** 和**背面（back）**
		1. 这里的**正面**和**背面** 对于封闭图形更像是**外面**和**里面**。
		2. **正面**是我们可以看到的外面的面，**背面**是我们看不到的里面的面。
		3. GPU的判断主要看三角形顶点的绕序，也就是这个三角形在模型里被定义出来时，三个顶点是顺时针还是逆时针排列。（一般来说顺时针是正面），法线方向也是同理
	2. **Cull Back 剔除背面**
		在部分模型例如：人物，石头，木桩等封闭模型，我们只看到**正面**所以一般unity默认**剔除背面**渲染**正面**
	3. **Cull Off    不剔除**
		 用在一些较薄的模型，叶子、纸片这些，正面背面我们很容易看到所以这个时候就需要**不剔除**，都渲染
	4. **Cull Front 剔除正面**
		1. 常用与特殊效果：**Outline**
			1. 第一遍Pass正常画人体
			2. 第二遍Pass先法线外扩(沿着法线扩大模型)，然后**Cull Front 剔除正面**，将颜色改为黑色或描边色
			3. 因为放大后的模型会多出一圈，但是，我们追求的效果是描边，如果正面也保留就会盖住原来的角色体，所以我们剔除正面，保留背面，设计描边色，边缘就露出一圈轮廓，实现描边效果
2. **ZTest**
	1. **ZTest LEqual** 深度测试 正常遮挡
		1. LEqual 即less equal 即$<=$
			1. 当当前片元深度<=记录的深度，就通过
	2. **ZTest Always** 强制通过
		1. 一般用于不想别遮挡的东西UI等
3. **ZWrite** ^013084
	1. 深度写入   GPU判断遮挡关系时需要判断深度，把深度信息存入Depth Buffer
		1. **ZWrite On**
			1. 这个物体画(渲染)完后把他的深度写进深度缓冲区一般正常物体(不透明物体，有正常的遮挡)
		2. **ZWrite Off**
			1. 透明或半透明物体因为不是简单的遮挡关系，所以只测不写，配合**Blend**处理
		3. 但是会有例外，**物体比较复杂时不写入深度会导致内部排序混乱**，前后遮挡关系等出现问题，一般会用预写深度Depth Prepass处理，先用一个 Pass 写深度（但是**不画颜色**：ColorMask 0），再用另一个 Pass 画半透明 ^81c78a
4. **Blend** 
	1. **Blend Off** 普通不透明材质
	2. **Blend SrcAlpha OneMinusSrcAlpha** 透明材质混合
		1. Blend Src和Dst的系数
			1. Src = Source = 当前片元颜色  
			2. Dst = Destination = 背景里已经存在颜色  
			3. Minus=“-”
			4. 所以是 混合（+） 【Src(当前片元颜色）\*  Alpha 】 和【（1-Alpha）\*  Dst（背景颜色）】  
				如果当前物体越不透明：  
					SrcAlpha 越大，OneMinusSrcAlpha 越小，背景占比越少
				常见透明(玻璃 UI 粒子 光效) Pass的渲染状态
				  ```Shader
				   //透明状态的渲染设置
				   Pass
				   {
					   ZWrite Off
					   Blend SrcAlpha OneMinusSrcAlpha
					   
					   HLSLPROGRAM
					   ...........
					   ENDHLSL
					   
				   }
			      ```
	1. **Blend One One**加法混合
		1. 特征：会越叠越亮，所以常用于：火焰，光（比如魔法光，能亮光）
5. **ColorMask**
	1. 控制颜色通道的RGBA写入
		1. **ColorMask RGBA**写入全部颜色缓冲通道
		2. **ColorMask RGB**写入RGB颜色缓冲通道，不写A（Alpha）
		3. **ColorMask A**只写A（Alpha）不写RGB
		4. **ColorMask 0**什么都不写
	2. **预写深度（ ZWrite & ColorMask）**
		1. 只写深度不写颜色
			 ```shader
			   Pass
			   {
				   ZWrite On
				   ColorMask 0
				   
				   HLSLPROGRAM
				   .......
				   ENDHLSL
			   }
			 ```
		1. 上面[](#^81c78a)提到**物体比较复杂时不写入深度会导致内部排序混乱**
			1. 一般用
				1. ``Pass 1：ZWrite On + ColorMask 0``只写深度不写颜色
				2. ``Pass 2：ZWrite Off + Blend``正式写半透明
				3. 其他用途：边缘光，隐形遮挡物（玩家角色和视角摄像机之间有障碍物如岩石等，这时岩石需要隐藏），优化渲染（一些复杂场景会分开深度和颜色，剔除遮挡片元，优化计算）
			```shader
			 //Pass深度
			 Pass
			 {
				 Name"DepthPrepass"
				 
				 Cull Back
				 ZWrite On
				 ZTest LEqual
				 ColorMask 0
				 
				 HLSLPROGRAM
				 ........
				 ENDHLSL
			 }
			//Pass颜色
			Pass
			{
				Name "TransparentColor"
				
				Cull Back
				ZWrite Off
				ZTest LEqual
				Blend SrcAlpha OneMinusSrcAlpha//正常混合
				
				HLSLPROGRAM
				.........
				ENDHLSL
			}
			```

### HLSL(GPU代码)
1. **HLSLPROGRAM** 代码的开始，分开渲染状态设置和GPU代码
2. **ENDHLSL** 代码的结束
3. **\#pragma vertex vert**//编译指令   指定 **vert** 函数作为顶点着色器的入口
	1. **把名为 vert 的函数指定为顶点着色器入口函数**
		1. 也就是 **\#pragam vertx XXXX**  XXX就是我们的命名，写成YesV，那就是从YesV进入，**vert**就是英文的缩写，常用。
	2. 定义顶点着色器函数（注意名字和前面编译指令里的保持一致）
	```hlsl
	#pragma vertx vert
	
	Varyings vert (Attributes input)//定义可以写到 ToonBasePass.hlsl 里面
	{
		.......
	}
    ```
4. **\#pragma fragment frag**//编译指令   指定 **frag** 函数作为片元着色器的入口，同上
5. **\#include"Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"** 引入的是 URP 提供的 Core.hlsl 工具库，使当前 Shader 可以使用其中定义好的常用函数、宏和变量，例如坐标变换相关函数，也可以写到ToonbasePass.hlsl里面
6. **Attributes**定义一种【数据包格式】的名字 **Varyings**同理
	1. 用这种数据包格式的【数据包】也有名字，**Attributes input** 就是指 **名字是input，格式是Attributes**的变量
	2. 在数据包里面，不同的数据成员即 **【字段】**，也有名字，一般用 “**.**” 链接，表示从该数据包里面该字段，如**inpu.positionOS**，是**IN** 这个数据包里的 **positionOS** 字段
	3. 【字段】里面的来源/用处标签，即【语义】semantic，也有名字，在冒号之后，如`float4 positionOS : POSITION`  这里的POSITION即【语义】，说明了**positionOS**的数据来源：从模型中接收**顶点位置**
		```hlsl
		struct Attributes//定义一个名为Attributes的数据包结构
		{
			//类型为float 四维向量从 Mesh 顶点位置读取数据，存入positionOS字段
			float4 positionOS: POSITION;
			//float二维向量 读取第一套贴图坐标 存入uv字段
			float2 uv :TEXCOORD0;
		};
		
		structVaryings//定义一个名为Varyings的数据包结构
		{
			//类型为float 四维向量 顶点着色器输出的裁剪空间位置（SV_POSITION）iSpryne
			float4 positionHCS :SV_POSITION;
			//类型为float 二维向量 读取第一套顶点着色器传给片元着色器的插值通道（TEXCOORDO）存入uv字段
			float2 uv :TEXCOORD0;
		}；
		```
		
		```hlsl
		Varyings ToonVert(Attributes input)// 顶点着色器函数计算GPU代码  
		{  
		    Varyings output = (Varyings)0;  
		    UNITY_SETUP_INSTANCE_ID(input); 
		    UNITY_TRANSFER_INSTANCE_ID(input, output); 
		    UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(output);  
		    VertexPositionInputs p = GetVertexPositionInputs(input.positionOS.xyz);  
		    VertexNormalInputs n = GetVertexNormalInputs(input.normalOS, input.tangentOS);  
		    output.positionCS = p.positionCS; output.positionWS = p.positionWS;
			output.normalWS = n.normalWS; output.tangentWS = half4(n.tangentWS, 
			input.tangentOS.w * GetOddNegativeScale());  
			output.viewDirWS = GetWorldSpaceViewDir(p.positionWS); output.uv = 
			float4(TRANSFORM_TEX(input.uv, _BaseMap), input.uv);  
		    return output;  
		}
		```