
window.onload = function() {

	var chart = new CanvasJS.Chart("chartContainer", {
		animationEnabled: true,
		//title: {
		//text: "Desktop Search Engine Market Share - 2016"
		//},
		data: [{
			type: "pie",
			startAngle: 270,
			yValueFormatString: "##0\"%\"",
			indexLabel: "{label} {y}",
			dataPoints: [
				{y: 6, label: "Other"},
				{y: 5, label: "Inadequate employee training"},
				{y: 8, label: "Inadequate security systems available"},
				{y: 15, label: "Rushing and making a mistake"},
				{y: 20, label: "Tiredness"},
				{y: 23, label: "Using a mobile device"},
				{y: 23, label: "Being pressured or stressed"}
			]
		}]
	});
	chart.render();
	
	}