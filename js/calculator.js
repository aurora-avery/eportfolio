function calc() {
    var credithours1 = document.forms["calc1"]["credithours1"].valueAsNumber;
	var credithours2 = document.forms["calc1"]["credithours2"].valueAsNumber;
	var studenttype = document.forms["calc1"]["studenttype"].value;
	var totalcredits = credithours1 + credithours2
	if (studenttype == 1) {
		var tuition = (credithours1 * 101.5) + (credithours2 * 200) + (totalcredits * 23) + 110;
	}
	else if (studenttype == 2) {
		var tuition = (credithours1 * 177) + (credithours2 * 265) + ((credithours1 +  credithours2) * 23) + 110;
	}
	else if (studenttype == 3) {
		var tuition = (credithours1 * 257) + (credithours2 * 350) + ((credithours1 +  credithours2) * 23) + 110;
	}
	document.getElementById("outputarea").innerHTML = "Total tuition cost: $" + tuition;
}